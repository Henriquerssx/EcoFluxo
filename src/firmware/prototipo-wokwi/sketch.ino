// Protótipo IoT JLL — HVAC-01 (manutenção) + AGUA-01 (consumo de água)
// Placa: ESP32 DevKit | Simulador: Wokwi
// Versão Refatorada: Tolerância a Falhas Físicas, Watchdog Timer, Diagnóstico I2C e Gestão Estática de Memória (snprintf)

#include <Arduino.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <esp_task_wdt.h>

// Timeout do Watchdog Timer em segundos
#define WDT_TIMEOUT_S 5

// Define Pinos
const uint8_t PINO_E01_VIBRACAO    = 13;
const uint8_t PINO_E02_TEMPERATURA = 14;
const uint8_t PINO_E03_RECONHECER  = 27;
const uint8_t PINO_E04_FALHA       = 26;
const uint8_t PINO_E05_AGUA        = 4;
const uint8_t PINO_E06_CARGA       = 34;

const uint8_t PINO_S01_VERDE    = 25;
const uint8_t PINO_S02_AMARELO  = 33;
const uint8_t PINO_S03_VERMELHO = 32;
const uint8_t PINO_S04_AZUL     = 23;
const uint8_t PINO_S06_AGUA     = 19;

// Parâmetros de tolerância elétrica do ADC (12 bits: 0 a 4095)
// Detecta circuito aberto, cabo rompido ou pino flutuante sem botão de teste
const int ADC_LIMIAR_MIN_VALIDO = 40;
const int ADC_LIMIAR_MAX_VALIDO = 4055;

// Parâmetros das regras do protótipo (RP)
const unsigned long DEBOUNCE_MS             = 30;     // RP09
const unsigned long PRAZO_RECONHECIMENTO_MS = 15000;  // RP03: prazo reduzido para simulação (15 s)
const unsigned long PERIODO_AGUA_MS         = 10000;  // RP10: 10 segundos
const unsigned int  LITROS_POR_PULSO        = 10;     // RP10: 10 L
const unsigned int  LIMITE_CONSUMO_ALTO_L   = 50;     // RP11: 50 L
const uint8_t       PERIODOS_VAZAMENTO      = 3;      // RP12: 3 períodos
const float         AREA_PREDIO_M2          = 2000.0; // RP13: 2000 m²
const uint8_t       VARIACAO_MIN_CARGA      = 5;      // % para registrar nova carga

const unsigned long PISCA_LENTO_MS  = 500;
const unsigned long PISCA_RAPIDO_MS = 150;
const unsigned long PULSO_AGUA_MS   = 150;
const unsigned long AUTOTESTE_MS    = 1000;

// Declarações antecipadas (usando buffers estáticos const char*)
void registrar(const char* ativo, const char* evento, const char* destino, const char* detalhe);
void notificar(const char* destino, const char* ativo, const char* mensagem);

// Classe Botao: representa uma entrada do protótipo com filtro debounce por software (RP09)
class Botao {
 public:
  Botao(uint8_t pino) : pino_(pino) {}

  void iniciar() {
    pinMode(pino_, INPUT_PULLUP);
    estavel_ = digitalRead(pino_);
    ultimaLeitura_ = estavel_;
    tMudanca_ = millis();
  }

  bool foiPressionado() {
    bool leitura = digitalRead(pino_);
    unsigned long agora = millis();
    if (leitura != ultimaLeitura_) {
      ultimaLeitura_ = leitura;
      tMudanca_ = agora;
    }
    if ((agora - tMudanca_) >= DEBOUNCE_MS && leitura != estavel_) {
      estavel_ = leitura;
      return estavel_ == LOW;  // INPUT_PULLUP: pressionado = LOW
    }
    return false;
  }

 private:
  uint8_t pino_;
  bool estavel_ = HIGH;
  bool ultimaLeitura_ = HIGH;
  unsigned long tMudanca_ = 0;
};

// Classe Led: controle de modos luminosos
enum ModoLed { LED_APAGADO, LED_ACESO, LED_PISCA_LENTO, LED_PISCA_RAPIDO };

class Led {
 public:
  Led(uint8_t pino) : pino_(pino) {}

  void iniciar() {
    pinMode(pino_, OUTPUT);
    digitalWrite(pino_, LOW);
  }

  void definirModo(ModoLed modo) {
    if (modo != modo_) {
      modo_ = modo;
      tReferencia_ = millis();
    }
  }

  void pulsar(unsigned long duracaoMs) {
    fimPulso_ = millis() + duracaoMs;
  }

  void forcar(bool ligado) { digitalWrite(pino_, ligado ? HIGH : LOW); }

  void atualizar(unsigned long agora) {
    bool ligado = false;
    switch (modo_) {
      case LED_APAGADO:      ligado = (long)(fimPulso_ - agora) > 0; break;
      case LED_ACESO:        ligado = true; break;
      case LED_PISCA_LENTO:  ligado = ((agora - tReferencia_) / PISCA_LENTO_MS) % 2 == 0; break;
      case LED_PISCA_RAPIDO: ligado = ((agora - tReferencia_) / PISCA_RAPIDO_MS) % 2 == 0; break;
    }
    digitalWrite(pino_, ligado ? HIGH : LOW);
  }

 private:
  uint8_t pino_;
  ModoLed modo_ = LED_APAGADO;
  unsigned long tReferencia_ = 0;
  unsigned long fimPulso_ = 0;
};

// Estados do HVAC-01
enum EstadoHVAC {
  HVAC_NORMAL,
  HVAC_ALERTA,
  HVAC_EM_ATENDIMENTO,
  HVAC_CRITICO,
  HVAC_FALHA_SENSOR
};

class MonitorHVAC {
 public:
  void iniciar() {
    vibracao_ = temperatura_ = falha_ = false;
    reconhecido_ = escalonado_ = criticoReconhecido_ = false;
    tInicioProblema_ = 0;
    ocorrencias_ = 0;
    somaReparoMs_ = 0;
    estado_ = HVAC_NORMAL;
  }

  void alternarVibracao(unsigned long agora) {
    alternarProblema(vibracao_, "vibracao", agora);
  }

  void alternarTemperatura(unsigned long agora) {
    alternarProblema(temperatura_, "temperatura", agora);
  }

  void reconhecer(unsigned long agora) {
    if (falha_ || estado_ == HVAC_NORMAL) {
      registrar("HVAC-01", "ACAO INVALIDA", "-", "E03: nenhum evento ativo para reconhecer (RP08)");
      return;
    }
    if (reconhecido_ && (!critico() || criticoReconhecido_)) {
      registrar("HVAC-01", "ACAO REPETIDA", "-", "E03: evento ja reconhecido pelo tecnico");
      return;
    }

    reconhecido_ = true;
    if (critico()) criticoReconhecido_ = true;
    escalonado_ = false;

    char msgBuf[96];
    snprintf(msgBuf, sizeof(msgBuf), "Tempo de resposta: %.1f s (RP04)", (agora - tInicioProblema_) / 1000.0);
    registrar("HVAC-01", "RECONHECIDO", "-", msgBuf);
    notificar("Gestor", "HVAC-01", "Tecnico assumiu o atendimento: escalonamento cancelado");
    reavaliar(agora);
  }

  void definirFalhaSensor(bool falha, unsigned long agora) {
    if (falha == falha_) return;
    falha_ = falha;
    if (falha_) {
      reavaliar(agora);
    } else {
      registrar("HVAC-01", "LEITURA RETOMADA", "-", "Sensores reestabelecidos, reavaliando situacao (RP07)");
      reavaliar(agora);
    }
  }

  void atualizar(unsigned long agora) {
    if (falha_) return;
    if (estado_ == HVAC_ALERTA && !reconhecido_ && !escalonado_) {
      if (agora - tInicioProblema_ >= PRAZO_RECONHECIMENTO_MS) {
        escalonado_ = true;
        reavaliar(agora);
      }
    }
  }

  EstadoHVAC estado() const { return estado_; }
  bool critico() const { return problemas() >= 2 || escalonado_; }

  const char* nomeEstado() const {
    switch (estado_) {
      case HVAC_NORMAL:         return "NORMAL";
      case HVAC_ALERTA:         return "ALERTA";
      case HVAC_EM_ATENDIMENTO: return "EM ATENDIMENTO";
      case HVAC_CRITICO:        return "CRITICO";
      case HVAC_FALHA_SENSOR:   return "FALHA DE SENSOR";
    }
    return "?";
  }

  const char* nomeCurto() const {
    switch (estado_) {
      case HVAC_NORMAL:         return "NORMAL";
      case HVAC_ALERTA:         return "ALERTA";
      case HVAC_EM_ATENDIMENTO: return "ATENDIM.";
      case HVAC_CRITICO:        return "CRITICO";
      case HVAC_FALHA_SENSOR:   return "SEM LEIT";
    }
    return "?";
  }

 private:
  bool vibracao_, temperatura_, falha_;
  bool reconhecido_, escalonado_, criticoReconhecido_;
  unsigned long tInicioProblema_;
  unsigned int ocorrencias_;
  unsigned long somaReparoMs_;
  EstadoHVAC estado_;

  uint8_t problemas() const { return (vibracao_ ? 1 : 0) + (temperatura_ ? 1 : 0); }

  const char* descreverProblemas() const {
    if (vibracao_ && temperatura_) return "vibracao e temperatura";
    if (vibracao_) return "vibracao";
    if (temperatura_) return "temperatura";
    return "nenhum problema";
  }

  void alternarProblema(bool& problema, const char* nome, unsigned long agora) {
    char bufAux[96];
    if (falha_) {
      snprintf(bufAux, sizeof(bufAux), "Leitura de %s ignorada: falha de sensor ativa (RP06)", nome);
      registrar("HVAC-01", "LEITURA DESCARTADA", "-", bufAux);
      return;
    }
    uint8_t antes = problemas();
    problema = !problema;

    if (problema) {
      if (antes == 0) {
        tInicioProblema_ = agora;
        reconhecido_ = escalonado_ = criticoReconhecido_ = false;
      }
      snprintf(bufAux, sizeof(bufAux), "%s acima do normal", nome);
      registrar("HVAC-01", "PROBLEMA DETECTADO", "-", bufAux);
    } else {
      snprintf(bufAux, sizeof(bufAux), "%s voltou ao normal", nome);
      registrar("HVAC-01", "PROBLEMA RESOLVIDO", "-", bufAux);
      if (problemas() == 0) {
        unsigned long duracao = agora - tInicioProblema_;
        ocorrencias_++;
        somaReparoMs_ += duracao;
        float mttr = (somaReparoMs_ / ocorrencias_) / 1000.0;
        snprintf(bufAux, sizeof(bufAux), "Duracao: %.1f s, MTTR: %.1f s em %u ocorrencia(s) (RP05)",
                 duracao / 1000.0, mttr, ocorrencias_);
        registrar("HVAC-01", "OCORRENCIA ENCERRADA", "-", bufAux);
        reconhecido_ = escalonado_ = criticoReconhecido_ = false;
      }
    }
    reavaliar(agora);
  }

  EstadoHVAC calcularEstado() const {
    if (falha_) return HVAC_FALHA_SENSOR;
    if (problemas() == 0) return HVAC_NORMAL;
    if (reconhecido_) return HVAC_EM_ATENDIMENTO;
    return critico() ? HVAC_CRITICO : HVAC_ALERTA;
  }

  void reavaliar(unsigned long agora) {
    if (!falha_ && reconhecido_ && critico() && !criticoReconhecido_) {
      reconhecido_ = false;
      registrar("HVAC-01", "AGRAVAMENTO", "-", "Novo problema durante o atendimento: situacao passou a critica");
    }

    EstadoHVAC novo = calcularEstado();
    if (novo == estado_) return;

    char transicao[64];
    snprintf(transicao, sizeof(transicao), "%s -> %s", nomeEstado(),
             (novo == HVAC_NORMAL ? "NORMAL" :
              novo == HVAC_ALERTA ? "ALERTA" :
              novo == HVAC_EM_ATENDIMENTO ? "EM ATENDIMENTO" :
              novo == HVAC_CRITICO ? "CRITICO" : "FALHA DE SENSOR"));
    EstadoHVAC anterior = estado_;
    estado_ = novo;
    registrar("HVAC-01", "MUDANCA ESTADO", "-", transicao);

    char msgNotif[128];
    switch (novo) {
      case HVAC_ALERTA:
        if (anterior != HVAC_CRITICO) {
          snprintf(msgNotif, sizeof(msgNotif), "Alerta: %s acima do normal. Confirme em ate 15 s (E03)", descreverProblemas());
          notificar("Tecnico", "HVAC-01", msgNotif);
        }
        break;
      case HVAC_CRITICO:
        if (problemas() >= 2) {
          notificar("Tecnico+Gestor", "HVAC-01", "Situacao critica: vibracao e temperatura acima do normal (RP02)");
        } else {
          notificar("Tecnico+Gestor", "HVAC-01", "Situacao critica: alerta nao reconhecido em 15 s (RP03)");
        }
        break;
      case HVAC_FALHA_SENSOR:
        notificar("Tecnico", "HVAC-01", "Falha de sensor: comunicacao perdida, leituras suspensas");
        break;
      case HVAC_NORMAL:
      case HVAC_EM_ATENDIMENTO:
        break;
    }
  }
};

// Classe MedidorAgua: consumo e detecção de vazamentos
enum EstadoAgua { AGUA_NORMAL, AGUA_ALTO, AGUA_VAZAMENTO, AGUA_SEM_LEITURA };

class MedidorAgua {
 public:
  void iniciar(unsigned long agora) {
    totalL_ = periodoL_ = 0;
    seguidos_ = 0;
    descartados_ = 0;
    falha_ = false;
    estado_ = AGUA_NORMAL;
    proximoFechamento_ = agora + PERIODO_AGUA_MS;
  }

  bool registrarPulso(unsigned long agora) {
    char bufAux[96];
    if (falha_) {
      descartados_++;
      snprintf(bufAux, sizeof(bufAux), "Pulso ignorado: falha de sensor ativa, total mantido em %lu L (RP14)", totalL_);
      registrar("AGUA-01", "PULSO DESCARTADO", "-", bufAux);
      return false;
    }
    totalL_ += LITROS_POR_PULSO;
    periodoL_ += LITROS_POR_PULSO;
    snprintf(bufAux, sizeof(bufAux), "+10 L, periodo: %u L, total: %lu L (RP10)", periodoL_, totalL_);
    registrar("AGUA-01", "PULSO", "-", bufAux);
    if (periodoL_ >= LIMITE_CONSUMO_ALTO_L && estado_ == AGUA_NORMAL) mudarEstado(AGUA_ALTO);
    return true;
  }

  void definirFalhaSensor(bool falha, unsigned long agora) {
    if (falha == falha_) return;
    falha_ = falha;
    if (falha_) {
      mudarEstado(AGUA_SEM_LEITURA);
    } else {
      char bufAux[80];
      snprintf(bufAux, sizeof(bufAux), "%u pulso(s) descartado(s) durante a falha", descartados_);
      registrar("AGUA-01", "LEITURA RETOMADA", "-", bufAux);
      periodoL_ = 0;
      seguidos_ = 0;
      descartados_ = 0;
      proximoFechamento_ = agora + PERIODO_AGUA_MS;
      mudarEstado(AGUA_NORMAL);
    }
  }

  void atualizar(unsigned long agora) {
    if ((long)(agora - proximoFechamento_) < 0) return;
    proximoFechamento_ += PERIODO_AGUA_MS;

    if (falha_) {
      registrar("AGUA-01", "PERIODO", "-", "Sem leitura: periodo nao contabilizado");
      periodoL_ = 0;
      return;
    }

    seguidos_ = (periodoL_ > 0) ? seguidos_ + 1 : 0;
    char bufAux[128];
    snprintf(bufAux, sizeof(bufAux), "periodo: %u L, total: %lu L, WUI: %.4f L/m2, periodos seguidos com consumo: %u (RP10/RP13)",
             periodoL_, totalL_, wui(), seguidos_);
    registrar("AGUA-01", "PERIODO", "-", bufAux);

    EstadoAgua novo = AGUA_NORMAL;
    if (seguidos_ >= PERIODOS_VAZAMENTO) novo = AGUA_VAZAMENTO;
    else if (periodoL_ >= LIMITE_CONSUMO_ALTO_L) novo = AGUA_ALTO;
    mudarEstado(novo);
    periodoL_ = 0;
  }

  EstadoAgua estado() const { return estado_; }
  unsigned int periodoL() const { return periodoL_; }
  float wui() const { return totalL_ / AREA_PREDIO_M2; }

  const char* nomeEstado() const {
    switch (estado_) {
      case AGUA_NORMAL:      return "CONSUMO NORMAL";
      case AGUA_ALTO:        return "CONSUMO ALTO";
      case AGUA_VAZAMENTO:   return "SUSPEITA DE VAZAMENTO";
      case AGUA_SEM_LEITURA: return "SEM LEITURA";
    }
    return "?";
  }

 private:
  unsigned long totalL_;
  unsigned int periodoL_;
  uint8_t seguidos_;
  unsigned int descartados_;
  bool falha_;
  EstadoAgua estado_;
  unsigned long proximoFechamento_;

  void mudarEstado(EstadoAgua novo) {
    if (novo == estado_) return;
    char transicao[64];
    snprintf(transicao, sizeof(transicao), "%s -> %s", nomeEstado(),
             (novo == AGUA_NORMAL ? "CONSUMO NORMAL" :
              novo == AGUA_ALTO ? "CONSUMO ALTO" :
              novo == AGUA_VAZAMENTO ? "SUSPEITA DE VAZAMENTO" : "SEM LEITURA"));
    estado_ = novo;
    registrar("AGUA-01", "MUDANCA ESTADO", "-", transicao);

    char msgNotif[128];
    switch (novo) {
      case AGUA_ALTO:
        snprintf(msgNotif, sizeof(msgNotif), "Consumo alto: %u L em 10 s (limite 50 L) (RP11)", periodoL_);
        notificar("Tecnico+Sustentabilidade", "AGUA-01", msgNotif);
        break;
      case AGUA_VAZAMENTO:
        snprintf(msgNotif, sizeof(msgNotif), "Suspeita de vazamento: consumo sem zerar ha %u periodos seguidos (RP12)", seguidos_);
        notificar("Tecnico+Gestor", "AGUA-01", msgNotif);
        break;
      case AGUA_SEM_LEITURA:
        notificar("Tecnico", "AGUA-01", "Hidrometro sem leitura: falha de sensor");
        break;
      case AGUA_NORMAL:
        break;
    }
  }
};

// Instâncias globais
Botao btnVibracao(PINO_E01_VIBRACAO);
Botao btnTemperatura(PINO_E02_TEMPERATURA);
Botao btnReconhecer(PINO_E03_RECONHECER);
Botao btnFalha(PINO_E04_FALHA);
Botao btnAgua(PINO_E05_AGUA);

Led ledVerde(PINO_S01_VERDE);
Led ledAmarelo(PINO_S02_AMARELO);
Led ledVermelho(PINO_S03_VERMELHO);
Led ledAzul(PINO_S04_AZUL);
Led ledAgua(PINO_S06_AGUA);

MonitorHVAC hvac;
MedidorAgua agua;
LiquidCrystal_I2C lcd(0x27, 16, 2);
bool lcdConectado = false;

bool falhaSensorManual = false;
bool falhaSensorFisico = false;
int cargaPct = 0;
int cargaRegistrada = -100;
unsigned long tLeituraCarga = 0;
unsigned long tDisplay = 0;

// Buffers estáticos para Display (ZERO fragmentação de heap)
char linhaLcd1[17] = "";
char linhaLcd2[17] = "";

// Função para log formatado sem alocação dinâmica (String)
void registrar(const char* ativo, const char* evento, const char* destino, const char* detalhe) {
  Serial.print("[");
  Serial.print((float)millis() / 1000.0, 2);
  Serial.print(" s] ");
  Serial.print(ativo);
  Serial.print(" | ");
  Serial.print(evento);
  if (strcmp(destino, "-") != 0) {
    Serial.print(" | Para: ");
    Serial.print(destino);
  }
  Serial.print(" | ");
  Serial.print(detalhe);
  Serial.print(" | HVAC: ");
  Serial.print(hvac.nomeEstado());
  Serial.print(", Agua: ");
  Serial.print(agua.nomeEstado());
  Serial.print(", Carga: ");
  Serial.print(cargaPct);
  Serial.println("%");
}

void notificar(const char* destino, const char* ativo, const char* mensagem) {
  registrar(ativo, "AVISO", destino, mensagem);
}

// Autoteste inicial dos LEDs
void autoteste() {
  if (lcdConectado) {
    lcd.clear();
    lcd.setCursor(0, 0); lcd.print("JLL HVAC+AGUA");
    lcd.setCursor(0, 1); lcd.print("Autoteste...");
  }
  Led* leds[] = {&ledVerde, &ledAmarelo, &ledVermelho, &ledAzul, &ledAgua};
  for (Led* led : leds) led->forcar(true);
  delay(AUTOTESTE_MS);
  for (Led* led : leds) led->forcar(false);
  registrar("SISTEMA", "AUTOTESTE", "-", "Todos os LEDs testados por 1 s");
}

// Leitura analógica de carga com detecção física de circuito aberto / pino flutuante
void lerCarga(unsigned long agora) {
  if (agora - tLeituraCarga < 200) return;
  tLeituraCarga = agora;

  int leituraRaw = analogRead(PINO_E06_CARGA);

  // Detecção de falha física de hardware sem depender de botão manual
  if (leituraRaw < ADC_LIMIAR_MIN_VALIDO || leituraRaw > ADC_LIMIAR_MAX_VALIDO) {
    if (!falhaSensorFisico) {
      falhaSensorFisico = true;
      char diagBuf[96];
      snprintf(diagBuf, sizeof(diagBuf), "Cabo rompido ou circuito aberto no pino ADC (raw: %d)", leituraRaw);
      registrar("HARDWARE", "FALHA FISICA SENSOR", "Tecnico", diagBuf);
      hvac.definirFalhaSensor(true, agora);
      agua.definirFalhaSensor(true, agora);
    }
  } else {
    if (falhaSensorFisico) {
      falhaSensorFisico = false;
      registrar("HARDWARE", "SENSOR RECONECTADO", "Tecnico", "Sinal eletrico ADC normalizado no sensor");
      if (!falhaSensorManual) {
        hvac.definirFalhaSensor(false, agora);
        agua.definirFalhaSensor(false, agora);
      }
    }

    cargaPct = map(leituraRaw, ADC_LIMIAR_MIN_VALIDO, ADC_LIMIAR_MAX_VALIDO, 0, 100);
    if (abs(cargaPct - cargaRegistrada) >= VARIACAO_MIN_CARGA) {
      cargaRegistrada = cargaPct;
      char bufCarga[80];
      snprintf(bufCarga, sizeof(bufCarga), "Carga do HVAC: %d%% (apenas registro, nao altera a situacao)", cargaPct);
      registrar("HVAC-01", "CARGA", "-", bufCarga);
    }
  }
}

// Processa botões manuais
void processarEntradas(unsigned long agora) {
  bool falhaBtn = btnFalha.foiPressionado();
  bool vib      = btnVibracao.foiPressionado();
  bool temp     = btnTemperatura.foiPressionado();
  bool pulso    = btnAgua.foiPressionado();
  bool recon    = btnReconhecer.foiPressionado();

  if (falhaBtn) {
    falhaSensorManual = !falhaSensorManual;
    bool falhaGeral = falhaSensorManual || falhaSensorFisico;
    registrar("SISTEMA", falhaGeral ? "COMUNICACAO PERDIDA" : "COMUNICACAO RESTABELECIDA", "-",
              falhaGeral ? "E04: sensores sem comunicacao (simulacao)" : "E04: sensores voltaram a comunicar");
    hvac.definirFalhaSensor(falhaGeral, agora);
    agua.definirFalhaSensor(falhaGeral, agora);
  }
  if (vib)   hvac.alternarVibracao(agora);
  if (temp)  hvac.alternarTemperatura(agora);
  if (pulso && agua.registrarPulso(agora)) ledAgua.pulsar(PULSO_AGUA_MS);
  if (recon) hvac.reconhecer(agora);
}

// Atualização de LEDs
void atualizarSaidas(unsigned long agora) {
  ModoLed verde = LED_APAGADO, amarelo = LED_APAGADO, vermelho = LED_APAGADO;
  switch (hvac.estado()) {
    case HVAC_NORMAL:         verde = LED_ACESO; break;
    case HVAC_ALERTA:         amarelo = LED_ACESO; break;
    case HVAC_EM_ATENDIMENTO: if (hvac.critico()) vermelho = LED_PISCA_LENTO; else amarelo = LED_PISCA_LENTO; break;
    case HVAC_CRITICO:        vermelho = LED_ACESO; break;
    case HVAC_FALHA_SENSOR:   vermelho = LED_PISCA_RAPIDO; break;
  }
  ledVerde.definirModo(verde);
  ledAmarelo.definirModo(amarelo);
  ledVermelho.definirModo(vermelho);

  bool emFalha = falhaSensorManual || falhaSensorFisico;
  ledAzul.definirModo(emFalha ? LED_APAGADO : LED_PISCA_LENTO);

  switch (agua.estado()) {
    case AGUA_NORMAL:      ledAgua.definirModo(LED_APAGADO); break;
    case AGUA_ALTO:        ledAgua.definirModo(LED_ACESO); break;
    case AGUA_VAZAMENTO:   ledAgua.definirModo(LED_PISCA_RAPIDO); break;
    case AGUA_SEM_LEITURA: ledAgua.definirModo(LED_APAGADO); break;
  }

  ledVerde.atualizar(agora);
  ledAmarelo.atualizar(agora);
  ledVermelho.atualizar(agora);
  ledAzul.atualizar(agora);
  ledAgua.atualizar(agora);
}

// Atualização do display LCD com buffers estáticos seguros (16 caracteres exatos)
void atualizarDisplay(unsigned long agora) {
  if (!lcdConectado) return;
  if (agora - tDisplay < 200) return;
  tDisplay = agora;

  char novaLinha1[17];
  char novaLinha2[17];

  bool emFalha = falhaSensorManual || falhaSensorFisico;
  if (emFalha) {
    snprintf(novaLinha1, sizeof(novaLinha1), "%-16s", "HVAC SEM LEITURA");
    snprintf(novaLinha2, sizeof(novaLinha2), "%-16s", "AGUA SEM LEITURA");
  } else {
    snprintf(novaLinha1, sizeof(novaLinha1), "%-9s C:%3d%%", hvac.nomeCurto(), cargaPct);
    snprintf(novaLinha2, sizeof(novaLinha2), "P:%4uL W:%.4f", agua.periodoL(), agua.wui());
  }

  if (strcmp(novaLinha1, linhaLcd1) != 0) {
    lcd.setCursor(0, 0);
    lcd.print(novaLinha1);
    strncpy(linhaLcd1, novaLinha1, sizeof(linhaLcd1));
  }
  if (strcmp(novaLinha2, linhaLcd2) != 0) {
    lcd.setCursor(0, 1);
    lcd.print(novaLinha2);
    strncpy(linhaLcd2, novaLinha2, sizeof(linhaLcd2));
  }
}

// Configuração inicial (Setup)
void setup() {
  Serial.begin(115200);
  delay(200);

  // 1. Configuração do Watchdog Timer (Timeout de 5 segundos)
  Serial.println(F("[INIT] Configurando Watchdog Timer do ESP32..."));
  esp_task_wdt_init(WDT_TIMEOUT_S, true);
  esp_task_wdt_add(NULL); // Adiciona loopTask ao monitoramento do WDT
  Serial.println(F("[INIT] Watchdog Timer ativo (5 s)."));

  btnVibracao.iniciar();
  btnTemperatura.iniciar();
  btnReconhecer.iniciar();
  btnFalha.iniciar();
  btnAgua.iniciar();

  ledVerde.iniciar();
  ledAmarelo.iniciar();
  ledVermelho.iniciar();
  ledAzul.iniciar();
  ledAgua.iniciar();

  // 2. Verificação de hardware no barramento I2C para o Display LCD
  Wire.begin();
  Wire.beginTransmission(0x27);
  uint8_t erroI2C = Wire.endTransmission();
  if (erroI2C == 0) {
    lcd.init();
    lcd.backlight();
    lcdConectado = true;
    Serial.println(F("[I2C_DIAG] Display LCD 16x2 detectado e respondendo no endereco 0x27."));
  } else {
    lcdConectado = false;
    Serial.println(F("[ERRO_CRITICO] Falha I2C: Display LCD desconectado ou com defeito!"));
    ledVermelho.definirModo(LED_PISCA_RAPIDO);
  }

  hvac.iniciar();
  falhaSensorManual = false;
  falhaSensorFisico = false;

  Serial.println(F("Prototipo JLL | HVAC-01 + AGUA-01 | formato: [tempo] ativo | evento | detalhe | situacao atual"));
  autoteste();
  if (lcdConectado) lcd.clear();

  agua.iniciar(millis());
  registrar("SISTEMA", "INICIALIZADO", "-", "HVAC-01 normal, AGUA-01 consumo normal, comunicacao ativa");
}

// Laço principal de execução (Loop)
void loop() {
  // Alimenta o Watchdog a cada iteração (evita reinício forçado)
  esp_task_wdt_reset();

  unsigned long agora = millis();
  processarEntradas(agora);
  hvac.atualizar(agora);
  agua.atualizar(agora);
  lerCarga(agora);
  atualizarSaidas(agora);
  atualizarDisplay(agora);
  delay(5);
}
