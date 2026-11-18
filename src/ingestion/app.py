"""
PROJETO: EcoFluxo - HydroVolt | Parceria JLL
SERVIÇO: Telemetry Ingestor (Bridge MQTT -> Supabase PostgreSQL v1.1)

Responsável por:
1. Subscrever os tópicos MQTT publicados pelos nós ESP32 (RF05).
2. Validar sintática e semanticamente o payload JSON multi-sensor (RF06 / RN08).
3. Resolver device_code -> (device_id, asset_id) no Supabase e persistir na tabela telemetry.
4. Atualizar o heartbeat de comunicação do dispositivo/ativo (RF07).
5. Gerar alertas operacionais na tabela alerts conforme schema v1.1 (RF08).
"""

import json
import logging
import math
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

MQTT_HOST = os.getenv("MQTT_HOST", "mqtt-broker").strip()
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
MQTT_TOPIC = os.getenv("MQTT_TOPIC", "jll/+/+/telemetria")
MQTT_USERNAME = os.getenv("MQTT_USERNAME", "").strip()
MQTT_PASSWORD = os.getenv("MQTT_PASSWORD", "").strip()
MQTT_USE_TLS = os.getenv("MQTT_USE_TLS", "false").lower() == "true"

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY", "")

VALID_TELEMETRY_STATUSES = {"STATUS_NORMAL", "STATUS_SENSOR_FAULT"}

# Limites físicos absolutos por grandeza para isolamento de falha de sensor (RF06 / RN08)
PHYSICAL_LIMITS: dict[str, tuple[float, float]] = {
    "temperatura_carcaca": (-20.0, 150.0),
    "temperatura_ambiente": (-40.0, 85.0),
    "umidade_ambiente": (0.0, 100.0),
    "vazao_instantanea": (0.0, 30.0),
    "corrente_rms": (0.0, 200.0),
}

# Cache local: device_code -> {"device_id": UUID, "asset_id": UUID | None}
_device_cache: dict[str, dict[str, str | None]] = {}


def _supabase_headers(prefer: str = "return=minimal") -> dict[str, str]:
    return {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": prefer,
    }


def validate_startup_config() -> None:
    """Valida credenciais obrigatórias antes de iniciar o loop MQTT."""
    if MQTT_USE_TLS:
        missing = []
        if not MQTT_HOST or MQTT_HOST == "mqtt-broker":
            missing.append("MQTT_HOST (diferente do padrão local 'mqtt-broker')")
        if not MQTT_USERNAME:
            missing.append("MQTT_USERNAME")
        if not MQTT_PASSWORD:
            missing.append("MQTT_PASSWORD")
        if missing:
            logger.error(
                "Configuração inválida para modo nuvem (MQTT_USE_TLS=true). "
                "Variáveis ausentes/inválidas no .env: %s",
                ", ".join(missing),
            )
            sys.exit(1)


def resolve_device_context(device_code: str) -> dict[str, str | None] | None:
    """Busca o UUID do dispositivo e do ativo associado no Supabase a partir do device_code."""
    if device_code in _device_cache:
        return _device_cache[device_code]

    if not SUPABASE_URL or not SUPABASE_KEY:
        logger.warning("Credenciais do Supabase ausentes; operando em modo dry-run.")
        return None

    url = f"{SUPABASE_URL}/rest/v1/devices?device_code=eq.{device_code}&select=id,asset_id"
    resp = requests.get(url, headers=_supabase_headers(), timeout=5)
    resp.raise_for_status()
    rows = resp.json()
    if not rows:
        logger.error("Dispositivo não cadastrado no banco: %s", device_code)
        return None

    context = {
        "device_id": rows[0]["id"],
        "asset_id": rows[0].get("asset_id"),
    }
    _device_cache[device_code] = context
    return context


def update_heartbeat(device_id: str, asset_id: str | None, timestamp_iso: str) -> None:
    """Atualiza timestamps de heartbeat em devices e assets (RF07)."""
    try:
        requests.patch(
            f"{SUPABASE_URL}/rest/v1/devices?id=eq.{device_id}",
            headers=_supabase_headers(),
            json={"last_ping": timestamp_iso},
            timeout=5,
        )
        if asset_id:
            requests.patch(
                f"{SUPABASE_URL}/rest/v1/assets?id=eq.{asset_id}",
                headers=_supabase_headers(),
                json={"last_communication_at": timestamp_iso},
                timeout=5,
            )
    except requests.RequestException as exc:
        logger.warning("Falha não bloqueante ao atualizar heartbeat: %s", exc)


def persist_telemetry(payload: dict) -> None:
    """Valida e persiste uma amostra de telemetria multi-sensor na tabela public.telemetry."""
    device_code = payload.get("device_code") or payload.get("device_id")
    sensor_id = payload.get("sensor_id")
    tipo_medicao = payload.get("tipo_medicao")
    unidade = payload.get("unidade")

    if not all([device_code, sensor_id, tipo_medicao, unidade]) or "valor" not in payload:
        raise ValueError(
            "Campos obrigatórios ausentes (esperado: device_id/device_code, "
            "sensor_id, tipo_medicao, valor, unidade)"
        )

    valor = float(payload["valor"])
    status = payload.get("status", "STATUS_NORMAL")

    # Isolamento de leitura fora dos limites físicos ou NaN/Inf (RF06 / RN08)
    if status not in VALID_TELEMETRY_STATUSES or math.isnan(valor) or math.isinf(valor):
        status = "STATUS_SENSOR_FAULT"
    elif tipo_medicao in PHYSICAL_LIMITS:
        min_lim, max_lim = PHYSICAL_LIMITS[tipo_medicao]
        if valor < min_lim or valor > max_lim:
            logger.warning(
                "Leitura fora dos limites físicos plausíveis (%s=%.4f %s). Marcando STATUS_SENSOR_FAULT.",
                tipo_medicao,
                valor,
                unidade,
            )
            status = "STATUS_SENSOR_FAULT"

    recorded_at = (
        payload.get("timestamp_coleta")
        or payload.get("recorded_at")
        or datetime.now(timezone.utc).isoformat()
    )

    device_ctx = resolve_device_context(str(device_code))
    if not device_ctx:
        return

    device_id = device_ctx["device_id"]
    asset_id = payload.get("asset_id") or device_ctx.get("asset_id")

    record = {
        "device_id": device_id,
        "asset_id": asset_id,
        "sensor_id": str(sensor_id),
        "tipo_medicao": str(tipo_medicao),
        "valor": round(valor, 4),
        "unidade": str(unidade),
        "status": status,
        "pulsos": int(payload.get("pulsos", 0)),
        "amostra": payload.get("amostra"),
        "boot_id": payload.get("boot_id"),
        "uptime_s": payload.get("uptime_s"),
        "hora_valida": bool(payload.get("hora_valida", True)),
        "recorded_at": recorded_at,
    }

    url = f"{SUPABASE_URL}/rest/v1/telemetry"
    resp = requests.post(
        url,
        headers=_supabase_headers(prefer="return=representation"),
        json=record,
        timeout=5,
    )

    # Desduplicação QoS 1 / FIFO microSD (uq_telemetry_dedup retorna 409 Conflict se já existir)
    if resp.status_code == 409:
        logger.info("Telemetria duplicada ignorada (deduplicação QoS 1): %s | %s", device_code, tipo_medicao)
        return

    resp.raise_for_status()
    inserted_rows = resp.json()
    telemetry_id = inserted_rows[0]["id"] if inserted_rows else None

    logger.info(
        "Telemetria persistida: %s | %s (%s) = %.4f %s | Status=%s",
        device_code,
        sensor_id,
        tipo_medicao,
        valor,
        unidade,
        status,
    )

    update_heartbeat(device_id, asset_id, recorded_at)

    if status == "STATUS_SENSOR_FAULT":
        if asset_id:
            create_fault_alert(
                asset_id=asset_id,
                device_id=device_id,
                device_code=str(device_code),
                telemetry_id=telemetry_id,
                sensor_id=str(sensor_id),
                tipo_medicao=str(tipo_medicao),
                measured_value=round(valor, 4),
                unidade=str(unidade),
            )
        else:
            logger.warning(
                "Falha de sensor (%s) em %s sem asset_id associado; alerta não gerado (asset_id NOT NULL).",
                sensor_id,
                device_code,
            )


def create_fault_alert(
    asset_id: str,
    device_id: str,
    device_code: str,
    telemetry_id: int | None,
    sensor_id: str,
    tipo_medicao: str,
    measured_value: float,
    unidade: str,
) -> None:
    """Registra incidente na tabela public.alerts conforme schema v1.1 (RF08)."""
    alert = {
        "asset_id": asset_id,
        "device_id": device_id,
        "telemetry_id": telemetry_id,
        "tipo_medicao": tipo_medicao,
        "measured_value": measured_value,
        "unidade": unidade,
        "severity": "Crítico",
        "status": "PENDENTE",
        "title": f"Falha de sensor {sensor_id} em {device_code}",
        "message": (
            f"O nó sensor {device_code} reportou STATUS_SENSOR_FAULT para {sensor_id} "
            f"({tipo_medicao}: {measured_value} {unidade})."
        ),
    }
    url = f"{SUPABASE_URL}/rest/v1/alerts"
    resp = requests.post(url, headers=_supabase_headers(), json=alert, timeout=5)
    resp.raise_for_status()
    logger.warning("Alerta Crítico gerado para %s (%s).", device_code, sensor_id)


def on_connect(client: mqtt.Client, userdata, flags, reason_code, properties=None) -> None:
    if reason_code == 0:
        logger.info(
            "Conectado ao Broker MQTT (%s:%s). Assinando tópico: %s",
            MQTT_HOST,
            MQTT_PORT,
            MQTT_TOPIC,
        )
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
    logger.info("Iniciando EcoFluxo Telemetry Ingestor (schema v1.1)...")
    validate_startup_config()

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
