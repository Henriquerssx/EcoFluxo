// Protótipo IoT JLL — HVAC-01 (manutenção) + AGUA-01 (consumo de água)
// Placa: ESP32 DevKit | Simulador: Wokwi

// Define Pinos
const uint8_t PINO_E01_VIBRACAO    = 13;
const uint8_t PINO_E02_TEMPERATURA = 14;
const uint8_t PINO_E03_RECONHECER  = 27;
const uint8_t PINO_E04_FALHA       = 26;
const uint8_t PINO_E05_AGUA        = 4;

const uint8_t PINO_S01_VERDE    = 25;
const uint8_t PINO_S02_AMARELO  = 33;
const uint8_t PINO_S03_VERMELHO = 32;
const uint8_t PINO_S04_AZUL     = 23;
const uint8_t PINO_S06_AGUA     = 19;

// Parâmetros
const unsigned long AUTOTESTE_MS   = 1000;  // todos os LEDs acesos na partida
const unsigned long BATIMENTO_MS   = 500;   // S04 pisca: sistema em funcionamento

// Classe Botao: representa uma entrada do protótipo (evento de sensor ou ação do técnico).
class Botao {
 public:
  Botao(uint8_t pino, const char* codigo, const char* descricao)
      : pino_(pino), codigo_(codigo), descricao_(descricao) {}

  void iniciar() {
    pinMode(pino_, INPUT_PULLUP);
    anterior_ = estaPressionado();
  }

  // INPUT_PULLUP: pressionado = LOW
  bool estaPressionado() const { return digitalRead(pino_) == LOW; }

  // Retorna true quando o botão passa de solto para pressionado.
  bool foiPressionado() {
    bool atual = estaPressionado();
    bool pressionou = atual && !anterior_;
    anterior_ = atual;
    return pressionou;
  }

  const char* codigo() const { return codigo_; }
  const char* descricao() const { return descricao_; }

 private:
  uint8_t pino_;
  const char* codigo_;
  const char* descricao_;
  bool anterior_ = false;
};

// Classe Led: representa uma saída luminosa do protótipo (S01...).
class Led {
 public:
  Led(uint8_t pino, const char* codigo) : pino_(pino), codigo_(codigo) {}

  void iniciar() {
    pinMode(pino_, OUTPUT);
    desligar();
  }

  void ligar()    { aceso_ = true;  digitalWrite(pino_, HIGH); }
  void desligar() { aceso_ = false; digitalWrite(pino_, LOW); }
  void alternar() { aceso_ ? desligar() : ligar(); }

  const char* codigo() const { return codigo_; }

 private:
  uint8_t pino_;
  const char* codigo_;
  bool aceso_ = false;
};

// Instâncias
Botao entradas[] = {
  Botao(PINO_E01_VIBRACAO,    "E01", "Vibracao do HVAC acima do normal"),
  Botao(PINO_E02_TEMPERATURA, "E02", "Temperatura do HVAC acima do normal"),
  Botao(PINO_E03_RECONHECER,  "E03", "Tecnico reconheceu o alerta"),
  Botao(PINO_E04_FALHA,       "E04", "Falha de comunicacao com os sensores"),
  Botao(PINO_E05_AGUA,        "E05", "Pulso do hidrometro (+10 L)"),
};
const uint8_t TOTAL_ENTRADAS = sizeof(entradas) / sizeof(entradas[0]);

Led ledVerde(PINO_S01_VERDE, "S01");
Led ledAmarelo(PINO_S02_AMARELO, "S02");
Led ledVermelho(PINO_S03_VERMELHO, "S03");
Led ledAzul(PINO_S04_AZUL, "S04");
Led ledAgua(PINO_S06_AGUA, "S06");

Led* saidas[] = {&ledVerde, &ledAmarelo, &ledVermelho, &ledAzul, &ledAgua};
const uint8_t TOTAL_SAIDAS = sizeof(saidas) / sizeof(saidas[0]);

unsigned long ultimoBatimento = 0;

// Funções auxiliares

// Escreve uma linha no Serial Monitor: [tempo] origem | evento | detalhe
void registrar(const char* origem, const char* evento, const String& detalhe) {
  Serial.print("[");
  Serial.print(String(millis() / 1000.0, 2));
  Serial.print(" s] ");
  Serial.print(origem);
  Serial.print(" | ");
  Serial.print(evento);
  Serial.print(" | ");
  Serial.println(detalhe);
}

// Acende todos os LEDs por 1 s para confirmar que as saídas funcionam.
void autoteste() {
  for (uint8_t i = 0; i < TOTAL_SAIDAS; i++) saidas[i]->ligar();
  delay(AUTOTESTE_MS);
  for (uint8_t i = 0; i < TOTAL_SAIDAS; i++) saidas[i]->desligar();
  registrar("SISTEMA", "AUTOTESTE", "Todos os LEDs testados por 1 s");
}

// Percorre as entradas e registra cada botão pressionado.
void lerEntradas() {
  for (uint8_t i = 0; i < TOTAL_ENTRADAS; i++) {
    if (entradas[i].foiPressionado()) {
      registrar(entradas[i].codigo(), "PRESSIONADO", entradas[i].descricao());
    }
  }
}

// Faz o LED azul (S04) piscar enquanto o sistema está em execução.
void indicarFuncionamento(unsigned long agora) {
  if (agora - ultimoBatimento >= BATIMENTO_MS) {
    ultimoBatimento = agora;
    ledAzul.alternar();
  }
}

// setup e loop
void setup() {
  Serial.begin(115200);

  for (uint8_t i = 0; i < TOTAL_ENTRADAS; i++) entradas[i].iniciar();
  for (uint8_t i = 0; i < TOTAL_SAIDAS; i++) saidas[i]->iniciar();

  Serial.println("Prototipo JLL | HVAC-01 + AGUA-01 | arquitetura inicial");
  autoteste();
  registrar("SISTEMA", "INICIALIZADO", "Aguardando entradas E01 a E05");
}

void loop() {
  unsigned long agora = millis();
  lerEntradas();
  indicarFuncionamento(agora);
  delay(10);
}
