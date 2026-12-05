#pragma once

// MODELO dos dados de acesso do Wi-Fi e do broker MQTT. Copie para segredos.h (fora do Git)
// e troque cada valor de exemplo pelo real. Passo a passo: secao 3.4.3.22 da documentacao

// Wi-Fi em 2,4 GHz (o ESP32 nao conecta em redes so de 5 GHz). Rede reserva: so e usada
// enquanto nenhuma rede foi salva pelo portal (segurar o botao 10 s). Depois disso vale a do portal.
#define WIFI_SSID   "NOME_DA_REDE"
#define WIFI_SENHA  "SENHA_DA_REDE"

// Senha da rede do portal de configuracao (NOME_AP_PORTAL em config.h), WPA2: 8 a 63 caracteres
#define SENHA_AP_PORTAL  "SENHA_DO_PORTAL"

// Broker MQTT sobre TLS (porta 8883, RNF06): endereco em Deployment Overview, no EMQX Cloud
#define MQTT_URI      "mqtts://ENDERECO_DO_BROKER:8883"

// Credencial propria deste dispositivo, criada no broker (Access Control > Authentication)
#define MQTT_USUARIO  "USUARIO_DO_DISPOSITIVO"
#define MQTT_SENHA    "SENHA_DO_DISPOSITIVO"

// Certificado da autoridade certificadora (CA) do broker, em formato PEM (arquivo emqxsl-ca.crt,
// em Deployment Overview > CA Certificate). Cada linha do arquivo entre aspas, terminando em \n.
#define MQTT_CA_CERT \
  "-----BEGIN CERTIFICATE-----\n" \
  "COLE_AQUI_AS_LINHAS_DO_CERTIFICADO_CA\n" \
  "-----END CERTIFICATE-----\n"
