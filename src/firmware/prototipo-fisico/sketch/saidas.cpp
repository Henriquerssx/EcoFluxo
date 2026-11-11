#include <Arduino.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include "armazenamento.h"
#include "sensores.h"
#include "saidas.h"

const uint8_t LCD_ENDERECO = 0x27;    // se nao funcionar, troque 0x27 por 0x3F
static LiquidCrystal_I2C lcd(LCD_ENDERECO, 16, 2);

const uint8_t NUM_LEDS = 5;
const uint8_t PINOS_LED[NUM_LEDS] = {33, 25, 26, 32, 4};

// Falhas do sistema, depois das falhas dos sensores (a alternancia segue esta ordem).
const uint8_t MASCARA_JANELA = LED_A | LED_R;           // janela maior que TOLERANCIA_JANELA_MS
const uint8_t MASCARA_SD = LED_V | LED_A;               // cartao ausente ou com erro: nada e gravado
const uint8_t MASCARA_SD_INCOMPLETO = LED_V | LED_A | LED_Z;   // cartao aceitou a escrita so em parte
const uint8_t MASCARA_LCD = LED_V | LED_Z;              // LCD sem resposta no I2C
const uint8_t MAX_FALHAS_SISTEMA = 4;
const uint8_t MAX_FALHAS_ATIVAS = NUM_SENSORES * MAX_FALHAS_SENSOR + MAX_FALHAS_SISTEMA;

const uint8_t MASCARA_SAUDAVEL = LED_V;
const uint8_t MASCARA_TESTE = LED_V | LED_A | LED_R | LED_Z | LED_B;

const uint32_t LED_FALHA_MS = 200;             // "piscando rapido" (S03)
const uint32_t LED_BRANCO_MS = 1000;           // branco piscando lento (so vazamento; agua + energia)
const uint32_t LED_BRANCO_RAPIDO_MS = 250;     // branco piscando rapido (agua + vazamento)
const uint32_t ROTACAO_LED_MS = 2000;          // tempo de cada combinacao com varias falhas
const uint32_t TESTE_LAMPADAS_MS = 1000;       // todos os LEDs acesos apos a inicializacao

bool lcdOk = true;
static uint8_t ultimaMascara = 0xFF;           // forca a primeira escrita nos LEDs
static uint32_t fimTesteLampadas = 0;

// ---------- LCD ----------

// Verifica se o LCD responde no barramento I2C.
static bool testaLcd() {
  Wire.beginTransmission(LCD_ENDERECO);
  return Wire.endTransmission() == 0;
}

// Inicia o barramento I2C e o LCD e verifica se ele responde.
void iniciaLcd() {
  Wire.begin(21, 22);   // SDA = 21, SCL = 22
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
  lcd.print(sd ? "SD: OK          " : "SD: ERRO        ");
}

// Testa o LCD a cada ciclo e reinicia o display quando ele volta a responder.
void verificaLcd() {
  bool lcdAntes = lcdOk;
  lcdOk = testaLcd();
  if (lcdOk != lcdAntes) {   // avisa so na mudanca de estado, para nao poluir a serial
    Serial.println(lcdOk ? "LCD voltou a responder no I2C" : "!!! LCD parou de responder no I2C");
  }
  if (lcdOk && !lcdAntes) {
    lcd.init();
    lcd.backlight();
  }
}

// Escreve as duas linhas do LCD, com o aviso "SD!" quando o cartao nao esta gravando.
static void atualizaLcd(const char* linha1, const char* linha2) {
  char tmp[24];
  char buf[17];
  snprintf(buf, sizeof(buf), "%-16s", linha1);
  lcd.setCursor(0, 0);
  lcd.print(buf);

  // "SD!" avisa no display que o ciclo nao foi gravado (cartao ausente ou com erro).
  if (sdOk) {
    snprintf(tmp, sizeof(tmp), "%s", linha2);
  } else {
    snprintf(tmp, sizeof(tmp), "%s SD!", linha2);
  }
  snprintf(buf, sizeof(buf), "%-16s", tmp);
  lcd.setCursor(0, 1);
  lcd.print(buf);
}

// ---------- Telas (uma por sensor) ----------

// Textos do ultimo periodo de cada sensor, para trocar de tela sem esperar o proximo ciclo.
static char telas[NUM_SENSORES][2][17];
static uint8_t telaAtual = 0;
static bool temTelas = false;   // ainda na tela de abertura ate o primeiro periodo

static void desenhaTela() {
  if (!temTelas) return;
  atualizaLcd(telas[telaAtual][0], telas[telaAtual][1]);
}

void guardaTelas(const Leitura* leituras) {
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    snprintf(telas[i][0], sizeof(telas[i][0]), "%s", leituras[i].lcd[0]);
    snprintf(telas[i][1], sizeof(telas[i][1]), "%s", leituras[i].lcd[1]);
  }
  temTelas = true;
  desenhaTela();
}

void proximaTela() {
  telaAtual = (telaAtual + 1) % NUM_SENSORES;
  desenhaTela();
}

// ---------- LEDs ----------

// Configura os pinos dos LEDs e comeca com todos apagados.
void iniciaLeds() {
  for (uint8_t i = 0; i < NUM_LEDS; i++) {
    pinMode(PINOS_LED[i], OUTPUT);
    digitalWrite(PINOS_LED[i], LOW);
  }
}

// Marca ate quando todos os LEDs ficam acesos no teste de lampadas.
void iniciaTesteLampadas(uint32_t agora) {
  fimTesteLampadas = agora + TESTE_LAMPADAS_MS;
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
//   so agua: aceso fixo | so energia: apagado | agua e energia: piscando (1 s)
//   so vazamento: piscando lento (1 s) | agua e vazamento: piscando rapido (250 ms)
static uint8_t mascaraBranco(uint32_t agora) {
#if USA_AGUA && USA_VAZAMENTO
  return ((agora / LED_BRANCO_RAPIDO_MS) & 1) ? LED_B : 0;
#elif USA_VAZAMENTO
  return ((agora / LED_BRANCO_MS) & 1) ? LED_B : 0;
#elif USA_AGUA && USA_ENERGIA
  return ((agora / LED_BRANCO_MS) & 1) ? LED_B : 0;
#elif USA_AGUA
  return LED_B;
#else
  return 0;
#endif
}

// Escolhe a combinacao de LEDs conforme as falhas ativas, sem bloquear o loop.
void atualizaLeds(uint32_t agora) {
  uint8_t mascara;
  if (agora < fimTesteLampadas) {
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

    mascara = n ? ativas[(agora / ROTACAO_LED_MS) % n] : MASCARA_SAUDAVEL;
    // Vermelho pisca rapido (S03); os outros LEDs da combinacao ficam fixos.
    if ((mascara & LED_R) && ((agora / LED_FALHA_MS) & 1)) mascara &= ~LED_R;
  }
  mascara |= mascaraBranco(agora);
  escreveLeds(mascara);
}
