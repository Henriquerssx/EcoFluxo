"""
PROJETO: EcoFluxo - HydroVolt | Parceria JLL
SERVIÇO: Telemetry Ingestor (Bridge MQTT -> Supabase PostgreSQL)

Responsável por:
1. Subscrever os tópicos MQTT publicados pelos nós ESP32 (RF05).
2. Validar sintática e semanticamente o payload JSON (RF06 / RN08).
3. Resolver o device_code para o device_id no Supabase e persistir a série temporal.
4. Gerar alertas automáticos em caso de falha de hardware ou anomalia (RF08).
"""

import json
import logging
import os
import sys
import time
from datetime import datetime, timezone

import paho.mqtt.client as mqtt
import requests
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("ecofluxo-ingestor")

MQTT_HOST = os.getenv("MQTT_HOST", "mqtt-broker")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
MQTT_TOPIC = os.getenv("MQTT_TOPIC", "jll/+/+/telemetria")
MQTT_USERNAME = os.getenv("MQTT_USERNAME", "")
MQTT_PASSWORD = os.getenv("MQTT_PASSWORD", "")
MQTT_USE_TLS = os.getenv("MQTT_USE_TLS", "false").lower() == "true"

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY", "")

VALID_STATUSES = {
    "OPERACIONAL",
    "FALHA_CABO_ROMPIDO",
    "FALHA_CURTO_CIRCUITO",
    "FALHA_I2C_LCD",
    "OFFLINE",
}

# Cache local de device_code -> device_id (UUID) para evitar consultas repetidas
_device_cache: dict[str, str] = {}


def _supabase_headers() -> dict[str, str]:
    return {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }


def resolve_device_id(device_code: str) -> str | None:
    """Busca o UUID do dispositivo no Supabase a partir do device_code."""
    if device_code in _device_cache:
        return _device_cache[device_code]

    if not SUPABASE_URL or not SUPABASE_KEY:
        logger.warning("Credenciais do Supabase ausentes; operando em modo dry-run.")
        return None

    url = f"{SUPABASE_URL}/rest/v1/devices?device_code=eq.{device_code}&select=id"
    resp = requests.get(url, headers=_supabase_headers(), timeout=5)
    resp.raise_for_status()
    rows = resp.json()
    if not rows:
        logger.error("Dispositivo não cadastrado no banco: %s", device_code)
        return None

    device_id = rows[0]["id"]
    _device_cache[device_code] = device_id
    return device_id


def persist_telemetry(payload: dict) -> None:
    """Valida e persiste uma amostra de telemetria na tabela public.telemetry."""
    device_code = payload.get("device_code") or payload.get("device_id")
    if not device_code:
        raise ValueError("Campo obrigatório ausente: device_code/device_id")

    pressure = float(payload.get("pressure_bar", 0.0))
    flow_rate = float(payload.get("flow_rate_lmin", 0.0))
    volume = float(payload.get("accumulated_volume_m3", 0.0))
    adc_raw = payload.get("adc_raw_value")
    status = payload.get("hardware_status", "OPERACIONAL")

    # Isolamento de leitura fora dos limites físicos (RF06 / RN08)
    if status not in VALID_STATUSES:
        status = "FALHA_CABO_ROMPIDO"
    if pressure < 0.0 or pressure > 15.0 or flow_rate < 0.0 or flow_rate > 50.0:
        logger.warning("Leitura fora dos limites físicos plausíveis: P=%.2f Q=%.2f", pressure, flow_rate)
        status = "FALHA_CABO_ROMPIDO"

    recorded_at = payload.get("recorded_at") or datetime.now(timezone.utc).isoformat()

    device_id = resolve_device_id(str(device_code))
    if not device_id:
        return

    record = {
        "device_id": device_id,
        "pressure_bar": round(pressure, 2),
        "flow_rate_lmin": round(flow_rate, 2),
        "accumulated_volume_m3": round(volume, 4),
        "adc_raw_value": int(adc_raw) if adc_raw is not None else None,
        "hardware_status": status,
        "recorded_at": recorded_at,
    }

    url = f"{SUPABASE_URL}/rest/v1/telemetry"
    resp = requests.post(url, headers=_supabase_headers(), json=record, timeout=5)
    resp.raise_for_status()
    logger.info("Telemetria persistida: %s | P=%.2f bar | Q=%.2f L/min | Status=%s",
                device_code, pressure, flow_rate, status)

    if status != "OPERACIONAL":
        create_hardware_alert(device_id, device_code, status)


def create_hardware_alert(device_id: str, device_code: str, status: str) -> None:
    """Registra incidente automático na tabela public.alerts em caso de falha física."""
    alert = {
        "device_id": device_id,
        "severity": "CRITICA",
        "title": f"Falha Física Detectada ({status})",
        "message": f"O nó sensor {device_code} reportou condição {status} durante ciclo de telemetria.",
        "code": status,
        "status": "PENDENTE",
    }
    url = f"{SUPABASE_URL}/rest/v1/alerts"
    resp = requests.post(url, headers=_supabase_headers(), json=alert, timeout=5)
    resp.raise_for_status()
    logger.warning("Alerta crítico gerado para %s: %s", device_code, status)


def on_connect(client: mqtt.Client, userdata, flags, reason_code, properties=None) -> None:
    if reason_code == 0:
        logger.info("Conectado ao Broker MQTT (%s:%s). Assinando tópico: %s",
                    MQTT_HOST, MQTT_PORT, MQTT_TOPIC)
        client.subscribe(MQTT_TOPIC, qos=1)
    else:
        logger.error("Falha na conexão MQTT. Código: %s", reason_code)


def on_message(client: mqtt.Client, userdata, msg: mqtt.MQTTMessage) -> None:
    try:
        data = json.loads(msg.payload.decode("utf-8"))
        persist_telemetry(data)
    except json.JSONDecodeError:
        logger.error("Payload JSON inválido no tópico %s: %s", msg.topic, msg.payload)
    except Exception as exc:
        logger.exception("Erro ao processar telemetria do tópico %s: %s", msg.topic, exc)


def main() -> None:
    logger.info("Iniciando EcoFluxo Telemetry Ingestor...")
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="ecofluxo-ingestor")

    if MQTT_USERNAME:
        client.username_pw_set(MQTT_USERNAME, MQTT_PASSWORD)
    if MQTT_USE_TLS:
        client.tls_set()

    client.on_connect = on_connect
    client.on_message = on_message

    while True:
        try:
            client.connect(MQTT_HOST, MQTT_PORT, keepalive=60)
            client.loop_forever()
        except Exception as exc:
            logger.error("Erro de conexão com broker MQTT (%s). Tentando novamente em 5s...", exc)
            time.sleep(5)


if __name__ == "__main__":
    main()
