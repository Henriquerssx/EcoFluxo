# Modularização do firmware: perfis de sensor (água, energia e dev)

&ensp;Este documento explica como o firmware do protótipo físico está organizado para que um mesmo código sirva a ESP32 diferentes: um dedicado ao sensor de água, outro dedicado ao sensor de energia e um terceiro com os dois sensores no mesmo dispositivo (modo dev). Descreve também o que já está pronto, o que falta e as decisões que dependem da equipe.

## 1. O problema

&ensp;Na instalação real, os sensores de água e de energia ficariam em lugares diferentes, cada um perto da sua fonte de dados, e cada ponto teria o seu próprio ESP32. Na bancada, isso não é possível: um único ESP32 precisa atender aos dois sensores. A orientação do professor é separar o código por sensor e usar uma configuração que indique qual sensor aquele ESP32 deve executar (água, energia ou os dois, no modo dev).

## 2. Como a escolha do perfil funciona

### 2.1 Escolha em tempo de compilação

&ensp;Compilar é converter o código C++ no binário que o ESP32 executa, e isso acontece no computador, antes da gravação. Na escolha em tempo de compilação, o perfil é definido nesse momento. O ESP32 recebe um binário que já contém apenas o código do perfil escolhido e não sabe que o código dos demais sensores existe.

&ensp;O fluxo é o seguinte:

1. Escolher o perfil no arquivo `config.h` (por exemplo, `#define PERFIL PERFIL_AGUA`).
2. Compilar e gravar.
3. O compilador, por meio de `#if` e `#ifdef`, ignora o código dos sensores que não pertencem ao perfil.
4. O binário gravado no ESP32 contém só o que o perfil pede.

&ensp;Dentro de cada arquivo de sensor, o conteúdo fica protegido por uma diretiva, como no exemplo:

```cpp
// sensor_energia.cpp
#include "config.h"
#ifdef USA_ENERGIA
  // ... código do sensor de energia ...
#endif
```

&ensp;Com o perfil de água, esse arquivo é lido, mas fica vazio para o compilador e não gera nenhum byte no ESP32. Todo o código continua existindo no repositório; a seleção só altera o que entra no binário.

### 2.2 Consequências

- Trocar o perfil de um ESP32 exige alterar o `config.h` e gravar novamente. Não é possível trocar remotamente.
- O `config.h` é um arquivo do código-fonte. Ele não é uma configuração gravada na memória do ESP32.
- No modo dev, os dois códigos entram no mesmo binário. É o único caso em que isso ocorre.

### 2.3 Memória persistente

&ensp;Em nenhum perfil o firmware grava o perfil na memória persistente do ESP32 (NVS, EEPROM ou `Preferences`). O perfil está dentro do próprio binário, que é gravado na flash como qualquer programa. Isso está de acordo com a regra do projeto de guardar na memória persistente apenas o estritamente necessário.

## 3. Alternativas avaliadas

| Opção | Funcionamento | Vantagem | Desvantagem |
|---|---|---|---|
| **A. `config.h` com `#define` e arquivos separados** | O perfil é escolhido no `config.h`, e `#ifdef` filtra os arquivos de sensor | Simples, sem custo extra de memória, funciona no Arduino IDE | Trocar o perfil exige recompilar |
| B. Um sketch por perfil | Pastas separadas (`agua/`, `energia/`, `dev/`) | Perfis independentes, sem `#ifdef` | Risco de duplicar o código comum |
| C. Ambientes do PlatformIO | Perfis definidos em `platformio.ini` | Troca de perfil simples e profissional | Exige migrar do Arduino IDE |
| D. Escolha em tempo de execução | Os dois códigos ficam no binário e o ESP32 lê o perfil de uma memória | Troca de perfil sem recompilar | Ocupa flash e RAM com os dois sensores e exige gravar na memória persistente |
| E. Uma tarefa FreeRTOS por sensor | Cada sensor roda em tarefa própria | Temporização independente | Consome RAM com as pilhas e é desnecessário para um ciclo de 10 s |

&ensp;A opção A é a recomendada: equilibra simplicidade, uso de memória e a orientação do professor. A opção C é a evolução natural dela, pois a estrutura de arquivos seria a mesma e só a origem do perfil mudaria.

## 4. Estrutura de arquivos

### 4.1 Organização

```
src/firmware/prototipo-fisico/
├── README.md
├── pendencias-prototipo-fisico.md
├── modularizacao.md
└── sketch/                  (pasta aberta no Arduino IDE)
    ├── sketch.ino           esqueleto: ciclo de medição, watchdog, setup e loop
    ├── sketch.yaml          placa padrão para o arduino-cli
    ├── config.h             perfil do dispositivo e parâmetros do ciclo
    ├── sensor.h             contrato comum de sensor
    ├── sensores.h/.cpp      lista dos sensores do perfil
    ├── sensor_agua.h/.cpp   somente o YF-S201
    ├── armazenamento.h/.cpp cartão microSD: CSV, gravação e restauração
    ├── saidas.h/.cpp        LCD, LEDs de estado e lógica de falhas
    ├── hora.h/.cpp          fuso horário e timestamp
    └── ciclo.h              identificação de um período fechado
```

&ensp;A pasta `sketch/` tem o mesmo nome do arquivo `sketch.ino`, o que o Arduino IDE exige. Os arquivos `.h` e `.cpp` precisam ficar dentro dela. O arquivo do sensor de energia (`sensor_energia.h/.cpp`) será acrescentado na próxima sprint.

### 4.2 Esqueleto e peças

&ensp;O esqueleto é formado por `sketch.ino`, `armazenamento` e `saidas`. Ele não conhece nenhum sensor: só percorre a lista `SENSORES` e usa o contrato de `sensor.h`. Cada sensor é uma peça que "personaliza" o esqueleto, informando:

- o `sensor_id` gravado no CSV;
- as medições de cada período (tipo, valor, unidade, casas decimais e a coluna `pulsos`);
- se a leitura teve falha (a leitura com falha é gravada com `STATUS_SENSOR_FAULT` e fica fora dos totais);
- as duas linhas de texto do LCD;
- os tipos de falha de medição e a combinação de LEDs de cada um;
- a medição que fecha o ciclo e carrega o estado a restaurar após um reinício.

### 4.3 Contrato comum de sensor

&ensp;Para evitar alocação dinâmica e `virtual`, o contrato é uma estrutura de ponteiros de função, constante e mantida na flash:

```cpp
struct Sensor {
  const char* id;                  // sensor_id no CSV
  const char* tipoRestauro;        // última medição do período, usada na restauração
  uint8_t nFalhas;
  const uint8_t* mascaraFalha;     // combinação de LEDs de cada falha
  void (*inicia)();
  void (*captura)(uint32_t decorridoMs, bool janelaAtrasada);
  void (*fecha)(Leitura& r);       // medições e texto do LCD
  void (*restaura)(uint32_t pulsos);
  bool (*falhaAtiva)(uint8_t i);
};
```

&ensp;O ciclo é dividido em `captura` e `fecha`. A `captura` lê e zera o que o sensor acumulou, e roda antes de o cartão ser consultado, para que o tempo gasto no cartão não altere a contagem do período. A `fecha` monta as medições depois que o cartão restaurou o estado do sensor.

&ensp;A lista de sensores é definida pelo perfil:

```cpp
const Sensor* const SENSORES[NUM_SENSORES] = {
#if USA_AGUA
  &sensorAgua,
#endif
};
```

&ensp;O mesmo código comum atende aos três perfis. O perfil apenas define quantos sensores entram na lista. Não existe um programa para o modo dev e outro para os demais.

### 4.4 Como incluir o sensor de energia

1. Criar `sensor_energia.h/.cpp` com uma constante `Sensor sensorEnergia`, envolvida em `#if USA_ENERGIA`.
2. Em `sensores.cpp`, acrescentar `&sensorEnergia` à lista, também sob `#if USA_ENERGIA`.
3. Em `config.h`, definir `USA_ENERGIA` para os perfis `PERFIL_ENERGIA` e `PERFIL_DEV` e remover o `#error` correspondente.

&ensp;`sketch.ino`, `armazenamento` e `saidas` não precisam ser alterados, desde que o sensor caiba nos limites do contrato (até 4 medições e 4 tipos de falha por sensor).

## 5. Estado atual da modularização

| Parte | Situação |
|---|---|
| `sketch.ino`, `armazenamento`, `saidas` | Esqueleto genérico, trabalham com a lista de sensores. |
| `hora`, `ciclo.h` | Independentes de sensor. |
| `sensor.h`, `sensores.*`, `config.h` | Contrato, lista e seleção de perfil. |
| `sensor_agua.*` | Sensor de água completo, cumprindo o contrato. |
| `sensor_energia.*` | Não existe (próxima sprint). |

&ensp;Comportamento adotado para vários sensores no mesmo dispositivo, com decisão ainda em aberto (ver pendências):

- um único `/telemetria.csv` para todos os sensores;
- o LCD mostra um sensor por período, em rodízio;
- a janela de medição atrasada invalida a leitura de todos os sensores.

&ensp;Um LED branco (GPIO 4) indica o perfil compilado: aceso fixo para água, apagado para energia e piscando para os dois sensores. Ele diz a quais sensores as demais luzes se referem e já está tratado em `saidas.cpp` para os três perfis.

&ensp;O perfil `PERFIL_ENERGIA` e o `PERFIL_DEV` ainda interrompem a compilação, pois o sensor de energia não existe.

## 6. Plano de etapas

1. Separar `armazenamento`, `saidas` e `hora` do `sketch.ino`. (concluída)
2. Extrair `sensor_agua` e criar o contrato comum de sensor. (concluída)
3. Generalizar `armazenamento` e `saidas` para trabalharem com uma lista de sensores. (concluída)
4. Criar o `config.h` e a seleção de perfil. (concluída)
5. Adicionar `sensor_energia`, após a definição do sensor (próxima sprint). O procedimento está na seção 4.4.

## 7. Impacto em memória

&ensp;Valores medidos na compilação para o perfil atual, com a placa "ESP32 Dev Module" (core 3.3.12) e a tabela de partições padrão:

| Recurso | Usado | Limite do perfil | Uso |
|---|---|---|---|
| Flash (programa) | 373.205 bytes | 1.310.720 bytes | 28% |
| RAM estática | 25.640 bytes | 327.680 bytes | 7% |

&ensp;Antes da separação em arquivos e do contrato de sensor, o mesmo firmware de água ocupava 372.837 bytes de flash e 25.624 bytes de RAM estática. A organização modular custou 368 bytes de flash (0,03% do limite) e 16 bytes de RAM estática.

&ensp;Os buffers do ciclo (`Leitura` por sensor, cerca de 140 bytes cada) ficam na pilha da tarefa do `loop()` e existem só durante o fechamento do período. O trecho de restauração do cartão lê do fim do CSV `200 + 400 x NUM_SENSORES` bytes, também na pilha (600 bytes com um sensor).

&ensp;Ressalvas:

- Os limites são os do perfil "ESP32 Dev Module", não necessariamente os do módulo físico usado. O modelo exato do módulo e o tamanho da flash devem ser confirmados no datasheet ou na etiqueta.
- A RAM estática não inclui o heap em uso nem a pilha. Esses valores só podem ser medidos em execução, com `ESP.getFreeHeap()`, `ESP.getMinFreeHeap()` e `uxTaskGetStackHighWaterMark(NULL)`.
- A estrutura em arquivos, o `config.h` e o contrato por ponteiros de função não usam `malloc`, `String` nem `virtual`. A tabela do contrato (`Sensor`) fica na flash.
- O maior consumo futuro de memória tende a vir do enlace celular (chip SIM) e do MQTT previstos para a sprint 3, e não da modularização. Também depende do sensor de energia, cuja biblioteca ainda não é conhecida.

## 8. Decisões pendentes da equipe

1. **Modelo do sensor de energia.** Define pinos, interface (ADC, UART ou I2C) e eventual conflito com o I2C do LCD.
2. **Medições do sensor de energia.** Por exemplo tensão, corrente, potência e energia acumulada. Define as linhas do CSV e o que precisa ser restaurado após reinício.
3. **Um CSV ou dois.** O formato atual já tem `sensor_id` e `tipo_medicao`, então um único `/telemetria.csv` serve aos dois. Em contrapartida, a restauração precisa recuperar o estado de cada sensor. Um arquivo por sensor simplifica a restauração, mas duplica a abertura do arquivo.
4. **LCD e LEDs no modo dev.** Com dois sensores, o display precisa alternar entre eles, e as falhas de cada sensor precisam entrar na lógica de combinação dos LEDs.
5. **Ferramenta de compilação.** Arduino IDE ou PlatformIO. Com o Arduino IDE, a opção A funciona sem alterar o fluxo atual.

&ensp;Sem as respostas 1 e 2, é possível deixar o contrato genérico (lista de medições por sensor, sem assumir pulsos) e testá-lo com a água. Há o risco de ser necessário ajustá-lo quando o sensor de energia for definido.
