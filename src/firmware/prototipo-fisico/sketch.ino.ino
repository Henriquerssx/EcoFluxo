// Medidor de agua com ESP32 + sensor YF-S201 + LED vermelho + LCD 16x2 I2C + microSD
// Registra a cada periodo (INTERVALO_MS) vazao, volume do periodo e volume acumulado
// em /telemetria.csv no cartao microSD, no formato de colunas dos RF04, RF05 e RF13.
// Leitura fisicamente impossivel recebe STATUS_SENSOR_FAULT: e gravada (nao descartada)
// e nao entra no volume acumulado (RF04, RF06, RN08, RP14).
// O limite de consumo e os alertas sao calculados na plataforma, nao aqui.
// Hora real: so estrutura (ver pendencias). Sem hora valida, timestamp_coleta fica vazio
// e o par boot_id + uptime_s permite ao backend reconstruir a hora depois.
//
// LCD I2C: GND -> GND | VCC -> 5V (VIN) | SDA -> GPIO 21 | SCL -> GPIO 22
// Modulo microSD (SPI): CS -> GPIO 5 | SCK -> GPIO 18 | MOSI -> GPIO 23 | MISO -> GPIO 19
//                       VCC -> 5V | GND -> GND
// Biblioteca: "LiquidCrystal I2C" (Frank de Brabander)
// SD, SPI, Wire e esp_task_wdt ja vem com o pacote ESP32.
// O cartao deve estar formatado em FAT32.

#include <Wire.h>
#include <SPI.h>
#include <SD.h>
#include <LiquidCrystal_I2C.h>
#include <esp_task_wdt.h>
#include <time.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // se nao funcionar, troque 0x27 por 0x3F

const uint8_t PINO_SENSOR = 27;   // fio amarelo (passando pelo divisor de tensao)
const uint8_t PINO_LED = 26;      // LED vermelho (com resistor de 220 ohms): falha de sensor

// Pinos do modulo microSD (SPI padrao VSPI do ESP32)
const uint8_t SD_CS   = 5;
const uint8_t SD_SCK  = 18;
const uint8_t SD_MISO = 19;
const uint8_t SD_MOSI = 23;

// Arquivo novo: o /dados.csv antigo tem outro esquema de colunas e nao e alterado.
const char ARQUIVO_LOG[] = "/telemetria.csv";
const char CSV_CABECALHO[] =
  "amostra,boot_id,uptime_s,timestamp_coleta,hora_valida,device_id,sensor_id,"
  "tipo_medicao,valor,unidade,status,pulsos";

// PENDENTE: identificadores ainda nao definidos pela equipe.
const char DEVICE_ID[] = "DEVICE_PENDENTE";
const char SENSOR_ID[] = "SENSOR_PENDENTE";

const char STATUS_NORMAL[] = "STATUS_NORMAL";
const char STATUS_FALHA[]  = "STATUS_SENSOR_FAULT";

// YF-S201 (datasheets de fabricantes): F(Hz) = 7,5 x Q(L/min), faixa de 1 a 30 L/min.
const float PULSOS_POR_LITRO = 450.0f;         // valor aproximado, calibrar com 1 L real
const float PULSOS_POR_SEG_POR_LMIN = 7.5f;
const float VAZAO_MAX_LMIN = 30.0f;            // acima disso a leitura e fisicamente impossivel

// Periodo de registro (RP10, RP13): 10 s, como no prototipo do Wokwi.
const uint32_t INTERVALO_MS = 10000;
// Janela mais longa que isso indica loop travado ou amostra perdida (valor provisorio).
const uint32_t TOLERANCIA_JANELA_MS = 15000;

const uint32_t WDT_TIMEOUT_S = 20;             // valor provisorio
const uint32_t LED_FALHA_MS = 200;             // "piscando rapido" (S03), valor provisorio

// Antes disso o relogio nao foi sincronizado (epoch ~ 14/11/2023, valor provisorio).
const time_t HORA_MINIMA_VALIDA = 1700000000;

const size_t TAM_CAUDA = 600;                  // bytes lidos do fim do CSV para restaurar a contagem
const uint8_t NUM_CAMPOS = 12;

volatile uint32_t pulsos = 0;                  // contador bruto do sensor (so a ISR escreve)
uint32_t pulsosAnterior = 0;
uint32_t pulsosValidosBoot = 0;                // pulsos validos desde este boot
uint32_t pulsosValidosBase = 0;                // pulsos validos restaurados do cartao
uint32_t amostraBoot = 0;                      // periodos fechados desde este boot
uint32_t amostraBase = 0;                      // ultimo numero de amostra restaurado do cartao
uint32_t bootId = 0;
uint32_t inicioJanela = 0;

bool sdOk = false;
bool restaurado = false;
bool falhaAtiva = false;
bool ledEstado = false;
uint32_t ultimoPiscaLed = 0;

struct Ciclo {
  uint32_t amostra;
  uint32_t uptimeS;
  char timestamp[26];     // ISO 8601 com offset, vazio se a hora nao e valida
  bool horaValida;
  bool falha;
};

void IRAM_ATTR contaPulso() {
  pulsos++;
}

// ---------- Cartao SD ----------

// Separa a linha em campos (sem strtok, para preservar campos vazios).
// Aceita a linha se for a medicao volume_acumulado, a ultima gravada em cada ciclo.
bool interpretaLinha(char* linha, uint32_t* amostra, uint32_t* boot, uint32_t* pulsosTotal) {
  char* campo[NUM_CAMPOS];
  uint8_t n = 0;
  campo[n++] = linha;
  for (char* c = linha; *c; c++) {
    if (*c == ',') {
      *c = 0;
      if (n >= NUM_CAMPOS) return false;
      campo[n++] = c + 1;
    }
  }
  if (n != NUM_CAMPOS) return false;
  if (strcmp(campo[7], "volume_acumulado") != 0) return false;
  *amostra = strtoul(campo[0], nullptr, 10);
  *boot = strtoul(campo[1], nullptr, 10);
  *pulsosTotal = strtoul(campo[11], nullptr, 10);
  return true;
}

// Le o fim do CSV e procura, de tras para frente, a ultima linha completa de volume_acumulado.
// Assim a contagem sobrevive a reinicios sem gravar nada na flash do ESP32.
void restauraDoCartao() {
  File f = SD.open(ARQUIVO_LOG, FILE_READ);
  if (!f) return;
  size_t tam = f.size();
  size_t lerN = tam > TAM_CAUDA ? TAM_CAUDA : tam;
  char buf[TAM_CAUDA + 1];
  f.seek(tam - lerN);
  size_t n = f.read((uint8_t*)buf, lerN);
  f.close();

  size_t fim = n;
  while (fim > 0) {
    while (fim > 0 && (buf[fim - 1] == '\n' || buf[fim - 1] == '\r')) fim--;
    if (fim == 0) break;
    size_t ini = fim;
    while (ini > 0 && buf[ini - 1] != '\n') ini--;

    char linha[160];
    size_t len = fim - ini;
    if (len < sizeof(linha)) {
      memcpy(linha, buf + ini, len);
      linha[len] = 0;
      uint32_t a, b, p;
      if (interpretaLinha(linha, &a, &b, &p)) {
        amostraBase = a;
        bootId = b + 1;
        pulsosValidosBase = p;
        return;
      }
    }
    fim = ini;
  }
}

// Tenta iniciar o cartao SD. Retorna true se funcionou.
bool iniciaSD() {
  SPI.begin(SD_SCK, SD_MISO, SD_MOSI, SD_CS);
  if (!SD.begin(SD_CS, SPI)) return false;
  if (SD.cardType() == CARD_NONE) return false;

  if (!SD.exists(ARQUIVO_LOG)) {
    File f = SD.open(ARQUIVO_LOG, FILE_WRITE);
    if (!f) return false;
    f.println(CSV_CABECALHO);
    f.close();
  }

  // Restaura a contagem uma unica vez. Se o cartao entrou depois do boot, o que foi
  // contado na RAM nesse intervalo e somado a base (amostraBoot e pulsosValidosBoot).
  if (!restaurado) {
    bootId = 1;
    restauraDoCartao();
    restaurado = true;
  }
  return true;
}

void escreveLinha(File& f, const Ciclo& c, const char* tipo, const char* valor,
                  const char* unidade, uint32_t pulsosLinha) {
  char linha[160];
  int n = snprintf(linha, sizeof(linha), "%lu,%lu,%lu,%s,%d,%s,%s,%s,%s,%s,%s,%lu\n",
                   (unsigned long)c.amostra, (unsigned long)bootId, (unsigned long)c.uptimeS,
                   c.timestamp, c.horaValida ? 1 : 0, DEVICE_ID, SENSOR_ID, tipo, valor, unidade,
                   c.falha ? STATUS_FALHA : STATUS_NORMAL, (unsigned long)pulsosLinha);
  if (n > 0) f.write((const uint8_t*)linha, n);
}

// Grava as 3 medicoes do ciclo com uma unica abertura do arquivo. volume_acumulado
// e sempre a ultima linha do ciclo (usada na restauracao apos reinicio).
void gravaCiclo(const Ciclo& c, uint32_t delta, uint32_t totalPulsos,
                float vazao, float volPeriodo, float volTotal) {
  if (!sdOk) {
    sdOk = iniciaSD();
    if (!sdOk) return;
  }

  File f = SD.open(ARQUIVO_LOG, FILE_APPEND);
  if (!f) {
    Serial.println("!!! Erro ao abrir arquivo no SD");
    sdOk = false;
    return;
  }

  char valor[16];
  snprintf(valor, sizeof(valor), "%.2f", vazao);
  escreveLinha(f, c, "vazao_instantanea", valor, "L/min", delta);
  snprintf(valor, sizeof(valor), "%.3f", volPeriodo);
  escreveLinha(f, c, "volume_periodo", valor, "L", delta);
  snprintf(valor, sizeof(valor), "%.3f", volTotal);
  escreveLinha(f, c, "volume_acumulado", valor, "L", totalPulsos);
  f.close();
}

// ---------- Hora ----------

void montaTimestamp(Ciclo& c) {
  time_t t = time(nullptr);
  c.horaValida = (t >= HORA_MINIMA_VALIDA);
  c.timestamp[0] = 0;
  if (c.horaValida) {
    struct tm info;
    localtime_r(&t, &info);
    strftime(c.timestamp, sizeof(c.timestamp), "%Y-%m-%dT%H:%M:%S-03:00", &info);
  }
}

// ---------- Saidas ----------

void atualizaLcd(bool falha, float volPeriodo, float volTotal) {
  char tmp[24];
  char buf[17];
  if (falha) {
    snprintf(tmp, sizeof(tmp), "SEM LEITURA");
  } else {
    snprintf(tmp, sizeof(tmp), "P:%.3fL NORMAL", volPeriodo);
  }
  snprintf(buf, sizeof(buf), "%-16s", tmp);
  lcd.setCursor(0, 0);
  lcd.print(buf);

  snprintf(tmp, sizeof(tmp), "T:%.3f L", volTotal);
  snprintf(buf, sizeof(buf), "%-16s", tmp);
  lcd.setCursor(0, 1);
  lcd.print(buf);
}

// LED vermelho pisca rapido durante a falha de sensor (S03), sem bloquear o loop.
void atualizaLed(uint32_t agora) {
  if (!falhaAtiva) {
    if (ledEstado) {
      ledEstado = false;
      digitalWrite(PINO_LED, LOW);
    }
    return;
  }
  if (agora - ultimoPiscaLed >= LED_FALHA_MS) {
    ultimoPiscaLed = agora;
    ledEstado = !ledEstado;
    digitalWrite(PINO_LED, ledEstado ? HIGH : LOW);
  }
}

// ---------- Ciclo de medicao ----------

void fechaPeriodo(uint32_t agora) {
  uint32_t decorrido = agora - inicioJanela;
  inicioJanela = agora;

  uint32_t p = pulsos;
  uint32_t delta = p - pulsosAnterior;   // seguro contra estouro do contador
  pulsosAnterior = p;

  float seg = decorrido / 1000.0f;
  float vazao = delta / (PULSOS_POR_SEG_POR_LMIN * seg);   // L/min

  // Falha: vazao acima da faixa fisica do sensor ou janela muito atrasada (amostra perdida).
  bool falha = (decorrido > TOLERANCIA_JANELA_MS) || (vazao > VAZAO_MAX_LMIN);
  falhaAtiva = falha;
  if (!falha) pulsosValidosBoot += delta;   // RN08, RP14: leitura com falha fora do total

  // Tenta o cartao antes dos calculos, para a base restaurada entrar no total deste ciclo.
  if (!sdOk) sdOk = iniciaSD();

  amostraBoot++;
  uint32_t totalPulsos = pulsosValidosBase + pulsosValidosBoot;
  float volPeriodo = delta / PULSOS_POR_LITRO;
  float volTotal = totalPulsos / PULSOS_POR_LITRO;

  Ciclo c;
  c.amostra = amostraBase + amostraBoot;
  c.uptimeS = agora / 1000;
  c.falha = falha;
  montaTimestamp(c);

  gravaCiclo(c, delta, totalPulsos, vazao, volPeriodo, volTotal);

  atualizaLcd(falha, volPeriodo, volTotal);

  Serial.print("amostra=");
  Serial.print(c.amostra);
  Serial.print(" vazao=");
  Serial.print(vazao, 2);
  Serial.print(" L/min total=");
  Serial.print(volTotal, 3);
  Serial.print(" L ");
  Serial.print(falha ? STATUS_FALHA : STATUS_NORMAL);
  Serial.print(" SD=");
  Serial.println(sdOk ? "OK" : "ERRO");
}

// ---------- Setup e loop ----------

void iniciaWatchdog() {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  esp_task_wdt_config_t cfg = {};
  cfg.timeout_ms = WDT_TIMEOUT_S * 1000;
  cfg.idle_core_mask = 0;
  cfg.trigger_panic = true;
  if (esp_task_wdt_reconfigure(&cfg) != ESP_OK) esp_task_wdt_init(&cfg);
#else
  esp_task_wdt_init(WDT_TIMEOUT_S, true);
#endif
  esp_task_wdt_add(NULL);   // monitora a tarefa do loop()
}

void setup() {
  Serial.begin(115200);
  setenv("TZ", "<-03>3", 1);   // BRT (UTC-3), RF10
  tzset();

  pinMode(PINO_LED, OUTPUT);
  pinMode(PINO_SENSOR, INPUT);
  attachInterrupt(digitalPinToInterrupt(PINO_SENSOR), contaPulso, FALLING);

  Wire.begin(21, 22);   // SDA = 21, SCL = 22
  lcd.init();
  lcd.backlight();

  iniciaWatchdog();

  sdOk = iniciaSD();
  lcd.setCursor(0, 0);
  lcd.print("Medidor de agua ");
  lcd.setCursor(0, 1);
  lcd.print(sdOk ? "SD: OK          " : "SD: ERRO        ");
  Serial.println(sdOk ? "SD iniciado" : "!!! Falha ao iniciar o SD (confira fiacao e FAT32)");

  inicioJanela = millis();
}

void loop() {
  esp_task_wdt_reset();
  uint32_t agora = millis();
  if (agora - inicioJanela >= INTERVALO_MS) fechaPeriodo(agora);
  atualizaLed(agora);
}