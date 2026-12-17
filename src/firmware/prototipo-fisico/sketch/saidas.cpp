#include <Arduino.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include "config.h"
#include "armazenamento.h"
#include "sensores.h"
#include "saidas.h"
#include "barramento.h"
#include "reinicio.h"
#include "rede.h"
#include "alerta.h"
#include "tempo.h"

const uint8_t LCD_ENDERECO = 0x27;    // se nao funcionar, troque 0x27 por 0x3F
static LiquidCrystal_I2C lcd(LCD_ENDERECO, 16, 2);

const uint8_t NUM_LEDS = 5;
const uint8_t PINOS_LED[NUM_LEDS] = {33, 25, 26, 32, 4};

// Falhas do sistema, depois das falhas dos sensores (a alternancia segue esta ordem).
const uint8_t MASCARA_JANELA = LED_A | LED_R;           // janela maior que TOLERANCIA_JANELA_MS
const uint8_t MASCARA_SD = LED_V | LED_A;               // cartao ausente ou com erro: nada e gravado
const uint8_t MASCARA_SD_INCOMPLETO = LED_V | LED_A | LED_Z;   // cartao aceitou a escrita so em parte
const uint8_t MASCARA_LCD = LED_V | LED_Z;              // LCD sem resposta no I2C
const uint8_t MASCARA_DEGRADADO = LED_V | LED_R;        // modo degradado: ciclo de reinicios, cartao desativado
const uint8_t MASCARA_SEM_WIFI = LED_A;                 // sem Wi-Fi: medicoes so no cartao
const uint8_t MASCARA_SEM_BROKER = LED_A | LED_Z;       // com Wi-Fi, mas sem sessao com o broker
// Alerta (comando MQTT ou limiar local, alerta.h): verde aceso e amarelo piscando. Nas demais
// combinacoes o amarelo fica fixo, entao o piscar nao se confunde com o V+A do cartao.
// PISCA_A nao e um pino: so marca que o amarelo desta combinacao pisca.
const uint8_t PISCA_A = 0x40;
const uint8_t MASCARA_ALERTA = LED_V | LED_A | PISCA_A;
// Portal do Wi-Fi aberto (portal.h): verde aceso e azul piscando. No V+Z do LCD o azul fica
// fixo. Com o portal aberto, "sem Wi-Fi" e "sem broker" nao aparecem: a falta de rede e
// proposital. PISCA_Z, como o PISCA_A, so marca que o azul desta combinacao pisca.
const uint8_t PISCA_Z = 0x80;
const uint8_t MASCARA_PORTAL = LED_V | LED_Z | PISCA_Z;
const uint8_t MAX_FALHAS_SISTEMA = 7;
const uint8_t MAX_FALHAS_ATIVAS = NUM_SENSORES * MAX_FALHAS_SENSOR + MAX_FALHAS_SISTEMA;

const uint8_t MASCARA_SAUDAVEL = LED_V;
const uint8_t MASCARA_TESTE = LED_V | LED_A | LED_R | LED_Z | LED_B;

const uint32_t LED_FALHA_MS = 200;             // "piscando rapido" (S03)
const uint32_t LED_ALERTA_MS = 500;            // amarelo piscando no alerta (S02)
const uint32_t LED_PORTAL_MS = 500;            // azul piscando com o portal do Wi-Fi aberto
const uint32_t LED_BRANCO_MS = 1000;           // branco piscando (so no PERFIL_DEV)
const uint32_t ROTACAO_LED_MS = 2000;          // tempo de cada combinacao com varias falhas
const uint32_t TESTE_LAMPADAS_MS = 1000;       // todos os LEDs acesos apos a inicializacao

bool lcdOk = true;
static uint8_t ultimaMascara = 0xFF;           // forca a primeira escrita nos LEDs
static Espera testeLampadas;                   // todos os LEDs acesos por TESTE_LAMPADAS_MS apos o setup()

// ---------- LCD ----------

// Verifica se o LCD responde no barramento I2C.
static bool testaLcd() {
  Wire.beginTransmission(LCD_ENDERECO);
  return Wire.endTransmission() == 0;
}

// Inicia o LCD e verifica se ele responde. O barramento I2C ja foi iniciado no setup().
void iniciaLcd() {
  lcdOk = testaLcd();
  if (!lcdOk) Serial.println("!!! LCD sem resposta no I2C (confira SDA/SCL, alimentacao e endereco)");
  lcd.init();
  lcd.backlight();
}

// Mostra a tela de abertura com a situacao do cartao.
void mostraInicio(bool sd) {
  lcd.setCursor(0, 0);
  lcd.print(TITULO_LCD);
  lcd.setCursor(0, 1);
  // Estado do cartao por extenso (SP05), no lugar de "SD: OK" / "SD: ERRO".
  lcd.print(modoDegradado() ? "Cartao desligado" : sd ? "Cartao SD: OK   " : "Cartao SD: ERRO ");
}

// Testa o LCD a cada ciclo e reinicia o display quando ele volta a responder. Sem resposta por
// PERIODOS_RECUPERA_I2C periodos seguidos, tenta liberar o barramento do LCD (barramento.h).
void verificaLcd() {
  static uint8_t periodosSemLcd = 0;
  bool lcdAntes = lcdOk;
  lcdOk = testaLcd();
  if (lcdOk) {
    periodosSemLcd = 0;
  } else if (++periodosSemLcd >= PERIODOS_RECUPERA_I2C) {
    periodosSemLcd = 0;
    ResultadoI2C r = recuperaI2C(Wire, PINO_SDA, PINO_SCL);
    if (r != I2C_LIVRE) {
      Serial.print("!!! LCD sem resposta, recuperacao do barramento: ");
      Serial.println(textoResultadoI2C(r));
    }
    lcdOk = testaLcd();
  }
  if (lcdOk != lcdAntes) {   // avisa so na mudanca de estado, para nao poluir a serial
    Serial.println(lcdOk ? "LCD voltou a responder no I2C" : "!!! LCD parou de responder no I2C");
  }
  if (lcdOk && !lcdAntes) {
    lcd.init();
    lcd.backlight();
  }
}

// Aviso do cartao (SP05): com o cartao sem gravar, a linha 2 alterna a cada AVISO_SD_MS entre o valor
// da tela e "Cartao SD: ERRO", por extenso, no lugar do antigo "SD!" no fim da linha (que gerou
// duvida no teste de usabilidade e tomava 4 colunas de todas as telas).
const uint32_t AVISO_SD_MS = 3000;
static const char TEXTO_AVISO_SD[] = "Cartao SD: ERRO";
static bool avisoSdNaTela(uint32_t agora) {
  return !sdOk && ((agora / AVISO_SD_MS) & 1);
}
// Fase atual da alternancia, decidida so em atualizaAvisoLcd: quem redesenha a tela (botao, novo
// periodo) usa a mesma fase, sem consultar millis() de novo e discordar na virada dos 3 s.
static bool avisoSdAtivo = false;

// Escreve as duas linhas do LCD (cada uma completada com espacos ate 16 colunas). comAvisoSd: falso
// na tela do portal do Wi-Fi, onde a linha 2 e o endereco que a pessoa precisa ler.
static void atualizaLcd(const char* linha1, const char* linha2, bool comAvisoSd = true) {
  char buf[COLUNAS_LCD + 1];
  snprintf(buf, sizeof(buf), "%-16s", linha1);
  lcd.setCursor(0, 0);
  lcd.print(buf);
  snprintf(buf, sizeof(buf), "%-16s", comAvisoSd && avisoSdAtivo && !sdOk ? TEXTO_AVISO_SD : linha2);
  lcd.setCursor(0, 1);
  lcd.print(buf);
}

// ---------- Telas do LCD (trocadas pelo botao) ----------

// Ordem das telas: primeiro as dos sensores implementados (na ordem de SENSORES),
// depois as reservadas para os sensores que ainda nao tem codigo (TELAS_PENDENTES).
const uint8_t MAX_TELAS_SENSORES = NUM_SENSORES * MAX_TELAS_SENSOR;
static char telas[MAX_TELAS_SENSORES][2][TAM_TEXTO_LCD];   // ultimas telas recebidas dos sensores
static uint8_t nTelasSensores = 0;
static bool telasProntas = false;                 // false ate o primeiro periodo fechar
static uint8_t telaAtual = 0;

static uint8_t totalTelas() {
  return telasProntas ? nTelasSensores + NUM_TELAS_PENDENTES : 0;
}

// Tela do portal do Wi-Fi: nome da rede do portal e endereco da pagina.
static void mostraTelaPortal() {
  char linha1[TAM_TEXTO_LCD];
  char linha2[TAM_TEXTO_LCD];
  snprintf(linha1, sizeof(linha1), "Wi-Fi %s", NOME_AP_PORTAL);
  snprintf(linha2, sizeof(linha2), "%u.%u.%u.%u", IP_AP_PORTAL[0], IP_AP_PORTAL[1],
           IP_AP_PORTAL[2], IP_AP_PORTAL[3]);
  atualizaLcd(linha1, linha2, false);   // o endereco nunca da lugar ao aviso do cartao
}

// Redesenha a tela escolhida. Com o portal aberto, mostra a tela do portal. Antes do primeiro
// periodo o LCD fica na tela de abertura.
static void mostraTelaAtual() {
  if (portalAberto()) {
    mostraTelaPortal();
    return;
  }
  if (!telasProntas) return;
  if (telaAtual < nTelasSensores) {
    atualizaLcd(telas[telaAtual][0], telas[telaAtual][1]);
  } else {
    atualizaLcd(TELAS_PENDENTES[telaAtual - nTelasSensores], "sem sensor");
  }
}

// Linha que passaria de 16 colunas seria cortada no display: avisa na serial (uma vez por texto
// diferente), para o erro aparecer no teste de bancada em vez de passar despercebido.
static void confereLargura(const char* linha) {
  static char ultimoAvisado[TAM_TEXTO_LCD] = "";
  if (strlen(linha) <= COLUNAS_LCD || strcmp(linha, ultimoAvisado) == 0) return;
  snprintf(ultimoAvisado, sizeof(ultimoAvisado), "%s", linha);
  Serial.print("!!! LCD: linha com mais de 16 colunas (cortada): \"");
  Serial.print(linha);
  Serial.println("\"");
}

// Copia as telas deste periodo, na ordem dos sensores, e mostra a escolhida.
void guardaTelas(const Leitura* leituras) {
  nTelasSensores = 0;
  for (uint8_t s = 0; s < NUM_SENSORES; s++) {
    for (uint8_t t = 0; t < leituras[s].nTelas && t < MAX_TELAS_SENSOR; t++) {
      confereLargura(leituras[s].tela[t][0]);
      confereLargura(leituras[s].tela[t][1]);
      memcpy(telas[nTelasSensores], leituras[s].tela[t], sizeof(telas[nTelasSensores]));
      nTelasSensores++;
    }
  }
  telasProntas = true;
  if (telaAtual >= totalTelas()) telaAtual = 0;
  mostraTelaAtual();
}

// Passa para a proxima tela (volta para a primeira no fim) e redesenha na hora,
// sem esperar o fim do periodo.
void proximaTela() {
  if (!telasProntas) return;
  telaAtual = (telaAtual + 1) % totalTelas();
  mostraTelaAtual();
}

void redesenhaLcd() {
  mostraTelaAtual();
}

// Chamar no loop(): com o cartao sem gravar, redesenha a tela quando a linha 2 alterna entre o
// valor e o aviso do cartao. Com o cartao bom, nao escreve nada (o I2C fica livre).
void atualizaAvisoLcd(uint32_t agora) {
  bool fase = avisoSdNaTela(agora);
  if (fase == avisoSdAtivo) return;
  avisoSdAtivo = fase;
  if (lcdOk && !portalAberto()) mostraTelaAtual();
}

uint8_t telaLcd() {
  return telasProntas ? telaAtual + 1 : 0;
}

uint8_t totalTelasLcd() {
  return totalTelas();
}

// ---------- LEDs ----------

// Configura os pinos dos LEDs e comeca com todos apagados.
void iniciaLeds() {
  for (uint8_t i = 0; i < NUM_LEDS; i++) {
    pinMode(PINOS_LED[i], OUTPUT);
    digitalWrite(PINOS_LED[i], LOW);
  }
}

// Comeca o teste de lampadas: todos os LEDs acesos por TESTE_LAMPADAS_MS a partir de agora.
void iniciaTesteLampadas(uint32_t agora) {
  testeLampadas.inicia(agora);
}

// Aplica a mascara aos pinos, sem reescrever se nada mudou.
static void escreveLeds(uint8_t mascara) {
  if (mascara == ultimaMascara) return;
  ultimaMascara = mascara;
  for (uint8_t i = 0; i < NUM_LEDS; i++) {
    digitalWrite(PINOS_LED[i], (mascara >> i) & 1 ? HIGH : LOW);
  }
}

// LED branco: indica o perfil do dispositivo, e nao o alerta do momento.
//   PERFIL_DEV: piscando (1 s) | qualquer outro perfil: aceso fixo
static uint8_t mascaraBranco(uint32_t agora) {
#if PERFIL == PERFIL_DEV
  return ((agora / LED_BRANCO_MS) & 1) ? LED_B : 0;
#else
  (void)agora;
  return LED_B;
#endif
}

// Escolhe a combinacao de LEDs conforme as falhas ativas, sem bloquear o loop.
void atualizaLeds(uint32_t agora) {
  uint8_t mascara;
  if (!testeLampadas.liberada(agora, TESTE_LAMPADAS_MS)) {
    mascara = MASCARA_TESTE;
  } else {
    // Combinacoes das falhas ativas: primeiro as dos sensores, depois as do sistema.
    uint8_t ativas[MAX_FALHAS_ATIVAS];
    uint8_t n = 0;
    for (uint8_t s = 0; s < NUM_SENSORES; s++) {
      const Sensor* sensor = SENSORES[s];
      for (uint8_t i = 0; i < sensor->nFalhas && i < MAX_FALHAS_SENSOR; i++) {
        if (sensor->falhaAtiva(i)) ativas[n++] = sensor->mascaraFalha[i];
      }
    }
    if (falhaJanela)                ativas[n++] = MASCARA_JANELA;
    if (!sdOk)                      ativas[n++] = MASCARA_SD;
    if (sdOk && gravacaoIncompleta) ativas[n++] = MASCARA_SD_INCOMPLETO;
    if (!lcdOk)                     ativas[n++] = MASCARA_LCD;
    if (modoDegradado())            ativas[n++] = MASCARA_DEGRADADO;
    if (portalAberto())             ativas[n++] = MASCARA_PORTAL;
    else if (!wifiConectado())      ativas[n++] = MASCARA_SEM_WIFI;
    // Sem sessao, ou com sessao mas sem os topicos de comando aceitos pelo broker (ACL): o
    // dispositivo nao receberia alertas, entao aparece como sem broker.
    else if (!canalComandoPronto()) ativas[n++] = MASCARA_SEM_BROKER;
    if (alertaLigado())             ativas[n++] = MASCARA_ALERTA;

    mascara = n ? ativas[(agora / ROTACAO_LED_MS) % n] : MASCARA_SAUDAVEL;
    // Vermelho pisca rapido (S03); os outros LEDs da combinacao ficam fixos.
    if ((mascara & LED_R) && ((agora / LED_FALHA_MS) & 1)) mascara &= ~LED_R;
    // Amarelo pisca so na combinacao do alerta (S02).
    if ((mascara & PISCA_A) && ((agora / LED_ALERTA_MS) & 1)) mascara &= ~LED_A;
    // Azul pisca so na combinacao do portal.
    if ((mascara & PISCA_Z) && ((agora / LED_PORTAL_MS) & 1)) mascara &= ~LED_Z;
    mascara &= ~(PISCA_A | PISCA_Z);
  }
  mascara |= mascaraBranco(agora);
  escreveLeds(mascara);
}

// ---------- Buzzer ----------

static const uint8_t MAX_ALERTAS_CONCLUIDOS = 8;
static bool estadoBuzzer = false;
static bool buzzerConcluido = false;
static bool concluidoSemId = false;
static bool ultimoRecusadoConcluido = false;
static uint32_t inicioBuzzerMs = 0;
static char alertaBuzzerAtual[48] = "";
static char alertasBuzzerConcluidos[MAX_ALERTAS_CONCLUIDOS][48] = {};
static uint8_t proxAlertaConcluido = 0;
// Aviso sonoro (bipaAviso): por DURACAO_AVISO_MS, grupos de bipesPorGrupo bipes. Cada grupo tem
// 2 x bipesPorGrupo fases: as pares ligadas (BIPE_MS), as impares desligadas (BIPE_MS), e a ultima
// desligada dura PAUSA_GRUPO_MS.
static bool bipando = false;
static bool bipeAlto = false;
static uint8_t bipesPorGrupo = 0;
static uint8_t faseGrupo = 0;
static uint32_t inicioAvisoMs = 0;
static uint32_t bipeFaseMs = 0;
static uint32_t duracaoFaseMs = 0;

// Tempo decorrido desde "desde". O loop() le millis() no inicio e so chama atualizaBuzzer() no fim:
// um comando tratado no meio guarda um millis() mais novo que "agora", e a subtracao sem sinal daria
// um valor enorme (desligaria o buzzer na hora). Nesse caso, conta como 0.
static uint32_t decorrido(uint32_t agora, uint32_t desde) {
  return (int32_t)(agora - desde) < 0 ? 0 : agora - desde;
}

static void copiaIdAlerta(char* destino, size_t tamanho, const char* origem) {
  if (!origem) {
    destino[0] = '\0';
    return;
  }
  snprintf(destino, tamanho, "%s", origem);
}

static bool alertaJaConcluido(const char* id) {
  if (!id || !id[0]) return concluidoSemId;
  for (uint8_t i = 0; i < MAX_ALERTAS_CONCLUIDOS; i++) {
    if (strcmp(alertasBuzzerConcluidos[i], id) == 0) return true;
  }
  return false;
}

static void registraAlertaConcluido(const char* id) {
  if (!id || !id[0]) {
    concluidoSemId = true;
    return;
  }
  concluidoSemId = false;
  if (alertaJaConcluido(id)) return;
  copiaIdAlerta(alertasBuzzerConcluidos[proxAlertaConcluido], sizeof(alertasBuzzerConcluidos[0]), id);
  proxAlertaConcluido = (proxAlertaConcluido + 1) % MAX_ALERTAS_CONCLUIDOS;
}

// Configura o pino do buzzer ativo como saida e garante inicio desligado (OFF).
void iniciaBuzzer() {
  pinMode(PINO_BUZZER, OUTPUT);
  digitalWrite(PINO_BUZZER, LOW);
  estadoBuzzer = false;
  buzzerConcluido = false;
  concluidoSemId = false;
  ultimoRecusadoConcluido = false;
  inicioBuzzerMs = 0;
  alertaBuzzerAtual[0] = '\0';
  memset(alertasBuzzerConcluidos, 0, sizeof(alertasBuzzerConcluidos));
  proxAlertaConcluido = 0;
}

// Liga (HIGH, continuo por DURACAO_BUZZER_MS) ou desliga (LOW) o buzzer ativo sem bloquear o loop.
// Verifica o estado atual antes de atuar: retorna false se ja estava no estado pedido ou se
// o pulso de 5 s ja foi concluido para esse mesmo alertaId (buffer circular evita re-tocar
// alertas intercalados ou reentregues apos reconexao MQTT).
bool acionaBuzzer(bool ligar, const char* alertaId) {
  const char* id = alertaId ? alertaId : "";
  if (ligar && alertaJaConcluido(id)) {
    ultimoRecusadoConcluido = true;
    return false;
  }
  // O comando de alerta Critico (ligar ou desligar) encerra um bipe em curso e solta o pino; se for
  // para ligar, o toque continuo religa logo abaixo.
  if (bipando && !estadoBuzzer) digitalWrite(PINO_BUZZER, LOW);
  bipando = false;
  bipeAlto = false;
  if (!ligar) {
    buzzerConcluido = false;
    concluidoSemId = false;
    ultimoRecusadoConcluido = false;
    alertaBuzzerAtual[0] = '\0';
    if (!estadoBuzzer) return false;
    estadoBuzzer = false;
    digitalWrite(PINO_BUZZER, LOW);
    return true;
  }

  buzzerConcluido = false;
  concluidoSemId = false;
  ultimoRecusadoConcluido = false;
  bool mesmoAlerta = strcmp(id, alertaBuzzerAtual) == 0;
  copiaIdAlerta(alertaBuzzerAtual, sizeof(alertaBuzzerAtual), id);
  if (estadoBuzzer) {
    if (!mesmoAlerta) inicioBuzzerMs = millis();   // novo alerta Critico reinicia a janela de 5 s
    return false;
  }
  estadoBuzzer = true;
  inicioBuzzerMs = millis();
  digitalWrite(PINO_BUZZER, HIGH);
  return true;
}

// Desliga o buzzer automaticamente apos DURACAO_BUZZER_MS (5 s), sem bloquear o loop() e sem
// depender de Wi-Fi ou broker. Memoriza o alerta concluido em anel para evitar reexecucao.
void atualizaBuzzer(uint32_t agora) {
  if (bipando && !estadoBuzzer) {
    uint32_t duracaoAviso = decorrido(agora, inicioAvisoMs);
    if (duracaoAviso >= DURACAO_AVISO_MS) {
      bipando = false;
      bipeAlto = false;
      digitalWrite(PINO_BUZZER, LOW);
      Serial.print("Buzzer (aviso) desligado automaticamente apos ");
      Serial.print(duracaoAviso);
      Serial.print(" ms (saida=LOW, wifi=");
      Serial.print(wifiConectado() ? "ON" : "OFF");
      Serial.print(", mqtt=");
      Serial.print(mqttConectado() ? "ON" : "OFF");
      Serial.println(")");
    } else if (decorrido(agora, bipeFaseMs) >= duracaoFaseMs) {
      uint8_t fasesPorGrupo = bipesPorGrupo * 2;
      bipeFaseMs = agora;
      faseGrupo = (faseGrupo + 1) % fasesPorGrupo;
      bipeAlto = (faseGrupo % 2) == 0;
      duracaoFaseMs = (faseGrupo == fasesPorGrupo - 1) ? PAUSA_GRUPO_MS : BIPE_MS;
      digitalWrite(PINO_BUZZER, bipeAlto ? HIGH : LOW);
    }
  }
  if (!estadoBuzzer) return;
  uint32_t duracaoBuzzer = decorrido(agora, inicioBuzzerMs);
  if (duracaoBuzzer < DURACAO_BUZZER_MS) return;
  estadoBuzzer = false;
  digitalWrite(PINO_BUZZER, LOW);
  buzzerConcluido = true;
  registraAlertaConcluido(alertaBuzzerAtual);
  Serial.print("Buzzer desligado automaticamente apos ");
  Serial.print(duracaoBuzzer);
  Serial.print(" ms (saida=LOW, wifi=");
  Serial.print(wifiConectado() ? "ON" : "OFF");
  Serial.print(", mqtt=");
  Serial.print(mqttConectado() ? "ON" : "OFF");
  Serial.println("; alerta permanece ativo no LED)");
}

bool buzzerLigado() {
  return estadoBuzzer;
}

bool buzzerConcluidoAlerta() {
  return buzzerConcluido || ultimoRecusadoConcluido;
}

// O toque continuo tem prioridade: com ele ligado, o aviso nao toca (bipaAviso).
ModoBuzzer modoBuzzer() {
  if (buzzerLigado()) return BUZZER_CONTINUO;
  if (bipando) return BUZZER_AVISO;
  return BUZZER_DESLIGADO;
}

bool bipaAviso(uint8_t vezes) {
  if (estadoBuzzer || vezes == 0) return false;
  if (vezes > 5) vezes = 5;
  bipando = true;
  bipeAlto = true;
  bipesPorGrupo = vezes;
  faseGrupo = 0;                     // fase 0: primeiro bipe do grupo, ligado
  inicioAvisoMs = millis();
  bipeFaseMs = inicioAvisoMs;
  duracaoFaseMs = BIPE_MS;
  digitalWrite(PINO_BUZZER, HIGH);
  return true;
}
