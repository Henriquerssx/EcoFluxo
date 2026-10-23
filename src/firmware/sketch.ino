// Protótipo IoT JLL — HVAC-01 (manutenção) + AGUA-01 (consumo de água)
// Placa: ESP32 DevKit | Simulador: Wokwi

#include <Wire.h>
#include <LiquidCrystal_I2C.h>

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

// Parâmetros das regras do protótipo (RP)
const unsigned long DEBOUNCE_MS             = 30;     // RP09
const unsigned long PRAZO_RECONHECIMENTO_MS = 15000;  // RP03: prazo reduzido para a simulação (30 min no RF08)
const unsigned long PERIODO_AGUA_MS         = 10000;  // RP10
const unsigned int  LITROS_POR_PULSO        = 10;     // RP10
const unsigned int  LIMITE_CONSUMO_ALTO_L   = 50;     // RP11
const uint8_t       PERIODOS_VAZAMENTO      = 3;      // RP12
const float         AREA_PREDIO_M2          = 2000.0; // RP13 (valor fictício)
const uint8_t       VARIACAO_MIN_CARGA      = 5;      // % para registrar nova carga

const unsigned long PISCA_LENTO_MS  = 500;
const unsigned long PISCA_RAPIDO_MS = 150;
const unsigned long PULSO_AGUA_MS   = 150;
const unsigned long AUTOTESTE_MS    = 1000;

// Declarações antecipadas (usadas pelas classes, definidas mais abaixo)
void registrar(const char* ativo, const char* evento, const char* destino, const String& detalhe);
void notificar(const char* destino, const char* ativo, const String& mensagem);

String segundos(unsigned long ms) {
  return String(ms / 1000.0, 1) + " s";
}

// Classe Botao: representa uma entrada do protótipo, com filtro de leituras instáveis e detecção de toque (RP09).
// Segurar o botão conta como um único toque e toques com menos de 30 ms são ignorados.
class Botao {
 public:
  Botao(uint8_t pino) : pino_(pino) {}

  void iniciar() {
    pinMode(pino_, INPUT_PULLUP);
    // Estado inicial seguro: um botão já pressionado na partida não gera evento.
    estavel_ = digitalRead(pino_);
    ultimaLeitura_ = estavel_;
    tMudanca_ = millis();
  }

  // Retorna true somente uma vez por toque válido.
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

// Classe Led: representa uma saída luminosa do protótipo (S01...), controlada por modo (apagado, aceso, piscando).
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
      tReferencia_ = millis();  // reinicia a fase do pisca
    }
  }

  // Pisca uma única vez (usado no pulso de água quando o LED está apagado).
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

// Classe MonitorHVAC: máquina de estados do HVAC-01 (RP01 a RP09)
// Prioridade: falha de sensor > crítico > alerta / em atendimento > normal
enum EstadoHVAC { HVAC_NORMAL, HVAC_ALERTA, HVAC_EM_ATENDIMENTO, HVAC_CRITICO, HVAC_FALHA_SENSOR };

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

  void alternarVibracao(unsigned long agora)    { alternarProblema(vibracao_, "vibracao", agora); }
  void alternarTemperatura(unsigned long agora) { alternarProblema(temperatura_, "temperatura", agora); }

  // E03: técnico confirma o alerta (RP04, RP08)
  void reconhecer(unsigned long agora) {
    if (falha_) {
      registrar("HVAC-01", "RECONHECIMENTO IGNORADO", "-",
                "Falha de sensor ativa: restabeleca a comunicacao (E04) antes de reconhecer");
      return;
    }
    if (problemas() == 0) {
      registrar("HVAC-01", "RECONHECIMENTO SEM EVENTO", "-",
                "Nenhum evento ativo para reconhecer, estado mantido (RP08)");
      return;
    }
    if (reconhecido_) {
      registrar("HVAC-01", "RECONHECIMENTO REPETIDO", "-",
                "Evento ja esta em atendimento, nenhuma mudanca");
      return;
    }
    EstadoHVAC anterior = estado_;
    reconhecido_ = true;
    criticoReconhecido_ = critico();
    registrar("HVAC-01", "RECONHECIDO", "Tecnico",
              "Tecnico confirmou o evento, tempo de resposta: " + segundos(agora - tInicioProblema_) + " (RP04)");
    if (anterior == HVAC_ALERTA) {
      registrar("HVAC-01", "ESCALONAMENTO CANCELADO", "Gestor",
                "Aviso ao gestor cancelado: alerta reconhecido dentro do prazo (RP04)");
    } else {
      notificar("Gestor", "HVAC-01", "Situacao critica assumida pelo tecnico");
    }
    reavaliar(agora);
  }

  // E04: perda / retorno da comunicação (RP06, RP07)
  void definirFalhaSensor(bool falha, unsigned long agora) {
    if (falha == falha_) return;
    falha_ = falha;
    if (!falha_ && problemas() > 0) {
      // RP07: o prazo de 15 s continua correndo durante a falha.
      if (!reconhecido_ && (agora - tInicioProblema_) >= PRAZO_RECONHECIMENTO_MS) escalonado_ = true;
      registrar("HVAC-01", "REAVALIACAO", "-",
                "Comunicacao restabelecida com " + descreverProblemas() + " ainda ativo(s) (RP07)");
    }
    reavaliar(agora);
  }

  // Chamado a cada loop: verifica o prazo de reconhecimento (RP03)
  void atualizar(unsigned long agora) {
    if (estado_ == HVAC_ALERTA && (agora - tInicioProblema_) >= PRAZO_RECONHECIMENTO_MS) {
      escalonado_ = true;
      registrar("HVAC-01", "PRAZO EXPIRADO", "-", "Alerta sem confirmacao ha 15 s (RP03)");
      reavaliar(agora);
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

  String descreverProblemas() const {
    if (vibracao_ && temperatura_) return "vibracao e temperatura";
    if (vibracao_) return "vibracao";
    if (temperatura_) return "temperatura";
    return "nenhum problema";
  }

  // 1º toque liga o problema, 2º toque indica que voltou ao normal (E01/E02)
  void alternarProblema(bool& problema, const char* nome, unsigned long agora) {
    if (falha_) {  // RP06
      registrar("HVAC-01", "LEITURA DESCARTADA", "-",
                String("Leitura de ") + nome + " ignorada: falha de sensor ativa (RP06)");
      return;
    }
    uint8_t antes = problemas();
    problema = !problema;

    if (problema) {
      if (antes == 0) {  // início de uma nova ocorrência
        tInicioProblema_ = agora;
        reconhecido_ = escalonado_ = criticoReconhecido_ = false;
      }
      registrar("HVAC-01", "PROBLEMA DETECTADO", "-", String(nome) + " acima do normal");
    } else {
      registrar("HVAC-01", "PROBLEMA RESOLVIDO", "-", String(nome) + " voltou ao normal");
      if (problemas() == 0) {  // RP05: fim da ocorrência
        unsigned long duracao = agora - tInicioProblema_;
        ocorrencias_++;
        somaReparoMs_ += duracao;
        registrar("HVAC-01", "OCORRENCIA ENCERRADA", "-",
                  "Duracao: " + segundos(duracao) + ", MTTR: " + segundos(somaReparoMs_ / ocorrencias_) +
                  " em " + String(ocorrencias_) + " ocorrencia(s) (RP05)");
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
    // Agravamento: alerta reconhecido que vira crítico precisa de novo reconhecimento.
    if (!falha_ && reconhecido_ && critico() && !criticoReconhecido_) {
      reconhecido_ = false;
      registrar("HVAC-01", "AGRAVAMENTO", "-",
                "Novo problema durante o atendimento: situacao passou a critica");
    }

    EstadoHVAC novo = calcularEstado();
    if (novo == estado_) return;

    String transicao = String(nomeEstado()) + " -> ";
    EstadoHVAC anterior = estado_;
    estado_ = novo;
    registrar("HVAC-01", "MUDANCA ESTADO", "-", transicao + nomeEstado());

    switch (novo) {
      case HVAC_ALERTA:  // RP01
        if (anterior != HVAC_CRITICO)
          notificar("Tecnico", "HVAC-01", "Alerta: " + descreverProblemas() + " acima do normal. Confirme em ate 15 s (E03)");
        break;
      case HVAC_CRITICO:  // RP02 / RP03
        notificar("Tecnico+Gestor", "HVAC-01",
                  problemas() >= 2 ? String("Situacao critica: vibracao e temperatura acima do normal (RP02)")
                                   : String("Situacao critica: alerta nao reconhecido em 15 s (RP03)"));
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

// Classe MedidorAgua: consumo, consumo alto, vazamento e WUI (RP10 a RP14)
// Prioridade: sem leitura > suspeita de vazamento > consumo alto > normal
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

  // E05: retorna true se o pulso foi contabilizado
  bool registrarPulso(unsigned long agora) {
    if (falha_) {  // RP14
      descartados_++;
      registrar("AGUA-01", "PULSO DESCARTADO", "-",
                "Pulso ignorado: falha de sensor ativa, total mantido em " + String(totalL_) + " L (RP14)");
      return false;
    }
    totalL_ += LITROS_POR_PULSO;
    periodoL_ += LITROS_POR_PULSO;
    registrar("AGUA-01", "PULSO", "-",
              "+10 L, periodo: " + String(periodoL_) + " L, total: " + String(totalL_) + " L (RP10)");
    // RP11: consumo alto detectado assim que o limite é atingido no período
    if (periodoL_ >= LIMITE_CONSUMO_ALTO_L && estado_ == AGUA_NORMAL) mudarEstado(AGUA_ALTO);
    return true;
  }

  void definirFalhaSensor(bool falha, unsigned long agora) {
    if (falha == falha_) return;
    falha_ = falha;
    if (falha_) {
      mudarEstado(AGUA_SEM_LEITURA);
    } else {
      // Retoma a medição do zero: o período interrompido não é confiável.
      registrar("AGUA-01", "LEITURA RETOMADA", "-",
                String(descartados_) + " pulso(s) descartado(s) durante a falha");
      periodoL_ = 0;
      seguidos_ = 0;
      descartados_ = 0;
      proximoFechamento_ = agora + PERIODO_AGUA_MS;
      mudarEstado(AGUA_NORMAL);
    }
  }

  // Fechamento de período a cada 10 s (RP10, RP12, RP13)
  void atualizar(unsigned long agora) {
    if ((long)(agora - proximoFechamento_) < 0) return;
    proximoFechamento_ += PERIODO_AGUA_MS;

    if (falha_) {
      registrar("AGUA-01", "PERIODO", "-", "Sem leitura: periodo nao contabilizado");
      periodoL_ = 0;
      return;
    }

    seguidos_ = (periodoL_ > 0) ? seguidos_ + 1 : 0;
    registrar("AGUA-01", "PERIODO", "-",
              "periodo: " + String(periodoL_) + " L, total: " + String(totalL_) + " L, WUI: " +
              String(wui(), 4) + " L/m2, periodos seguidos com consumo: " + String(seguidos_) + " (RP10/RP13)");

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
    String transicao = String(nomeEstado()) + " -> ";
    estado_ = novo;
    registrar("AGUA-01", "MUDANCA ESTADO", "-", transicao + nomeEstado());
    switch (novo) {
      case AGUA_ALTO:  // RP11
        notificar("Tecnico+Sustentabilidade", "AGUA-01",
                  "Consumo alto: " + String(periodoL_) + " L em 10 s (limite 50 L) (RP11)");
        break;
      case AGUA_VAZAMENTO:  // RP12
        notificar("Tecnico+Gestor", "AGUA-01",
                  "Suspeita de vazamento: consumo sem zerar ha " + String(seguidos_) + " periodos seguidos (RP12)");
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

bool falhaSensor = false;
int cargaPct = 0;
int cargaRegistrada = -100;
unsigned long tLeituraCarga = 0;
unsigned long tDisplay = 0;
String linhaLcd1 = "";
String linhaLcd2 = "";

// Funções auxiliares

// S05: uma linha por evento, legivel no Serial Monitor:
// [tempo] ATIVO | EVENTO | Para: destino | detalhe | HVAC: estado, Agua: estado, Carga: x%
void registrar(const char* ativo, const char* evento, const char* destino, const String& detalhe) {
  Serial.print("[");
  Serial.print(String(millis() / 1000.0, 2));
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

void notificar(const char* destino, const char* ativo, const String& mensagem) {
  registrar(ativo, "AVISO", destino, mensagem);
}

// Autoteste: todos os LEDs acesos por 1 s
void autoteste() {
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print("JLL HVAC+AGUA");
  lcd.setCursor(0, 1); lcd.print("Autoteste...");
  Led* leds[] = {&ledVerde, &ledAmarelo, &ledVermelho, &ledAzul, &ledAgua};
  for (Led* led : leds) led->forcar(true);
  delay(AUTOTESTE_MS);
  for (Led* led : leds) led->forcar(false);
  registrar("SISTEMA", "AUTOTESTE", "-", "Todos os LEDs testados por 1 s");
}

// E06: carga do HVAC, apenas registrada (não altera a situação)
void lerCarga(unsigned long agora) {
  if (agora - tLeituraCarga < 200) return;
  tLeituraCarga = agora;
  cargaPct = map(analogRead(PINO_E06_CARGA), 0, 4095, 0, 100);
  if (abs(cargaPct - cargaRegistrada) >= VARIACAO_MIN_CARGA) {
    cargaRegistrada = cargaPct;
    registrar("HVAC-01", "CARGA", "-",
              "Carga do HVAC: " + String(cargaPct) + "% (apenas registro, nao altera a situacao)");
  }
}

// Lê todos os botões. Ordem fixa para acionamentos simultâneos:
// falha de sensor primeiro (segurança), depois sensores, água e reconhecimento.
void processarEntradas(unsigned long agora) {
  bool falha  = btnFalha.foiPressionado();
  bool vib    = btnVibracao.foiPressionado();
  bool temp   = btnTemperatura.foiPressionado();
  bool pulso  = btnAgua.foiPressionado();
  bool recon  = btnReconhecer.foiPressionado();

  if (falha) {
    falhaSensor = !falhaSensor;
    registrar("SISTEMA", falhaSensor ? "COMUNICACAO PERDIDA" : "COMUNICACAO RESTABELECIDA", "-",
              falhaSensor ? "E04: sensores sem comunicacao" : "E04: sensores voltaram a comunicar");
    hvac.definirFalhaSensor(falhaSensor, agora);
    agua.definirFalhaSensor(falhaSensor, agora);
  }
  if (vib)   hvac.alternarVibracao(agora);
  if (temp)  hvac.alternarTemperatura(agora);
  if (pulso && agua.registrarPulso(agora)) ledAgua.pulsar(PULSO_AGUA_MS);
  if (recon) hvac.reconhecer(agora);
}

// Converte os estados em LEDs. Apenas um entre verde/amarelo/vermelho fica ativo.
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
  ledAzul.definirModo(falhaSensor ? LED_APAGADO : LED_PISCA_LENTO);  // batimento de comunicação

  switch (agua.estado()) {
    case AGUA_NORMAL:      ledAgua.definirModo(LED_APAGADO); break;  // pisca a cada pulso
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

String ajustar16(String texto) {
  while (texto.length() < 16) texto += ' ';
  return texto.substring(0, 16);
}

// S07: atualiza o LCD somente quando o conteúdo muda (evita cintilação)
void atualizarDisplay(unsigned long agora) {
  if (agora - tDisplay < 200) return;
  tDisplay = agora;
  char buf[24];
  String l1, l2;
  if (falhaSensor) {
    l1 = "HVAC SEM LEITURA";
    l2 = "AGUA SEM LEITURA";
  } else {
    snprintf(buf, sizeof(buf), "%-9s C:%3d%%", hvac.nomeCurto(), cargaPct);
    l1 = buf;
    snprintf(buf, sizeof(buf), "P:%4uL W:%.4f", agua.periodoL(), agua.wui());
    l2 = buf;
  }
  l1 = ajustar16(l1);
  l2 = ajustar16(l2);
  if (l1 != linhaLcd1) { lcd.setCursor(0, 0); lcd.print(l1); linhaLcd1 = l1; }
  if (l2 != linhaLcd2) { lcd.setCursor(0, 1); lcd.print(l2); linhaLcd2 = l2; }
}

// setup e loop
void setup() {
  Serial.begin(115200);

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

  lcd.init();
  lcd.backlight();

  // Estado inicial seguro: sem problemas, comunicação ativa, consumo zerado.
  hvac.iniciar();
  falhaSensor = false;

  Serial.println("Prototipo JLL | HVAC-01 + AGUA-01 | formato: [tempo] ativo | evento | detalhe | situacao atual");
  autoteste();
  lcd.clear();

  agua.iniciar(millis());
  registrar("SISTEMA", "INICIALIZADO", "-", "HVAC-01 normal, AGUA-01 consumo normal, comunicacao ativa");
}

void loop() {
  unsigned long agora = millis();
  processarEntradas(agora);
  hvac.atualizar(agora);
  agua.atualizar(agora);
  lerCarga(agora);
  atualizarSaidas(agora);
  atualizarDisplay(agora);
  delay(5);
}
