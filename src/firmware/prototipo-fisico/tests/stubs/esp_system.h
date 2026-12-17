#pragma once
enum esp_reset_reason_t { ESP_RST_POWERON = 1, ESP_RST_BROWNOUT = 2, ESP_RST_SW = 3, ESP_RST_TASK_WDT = 4 };
// Motivo do ultimo reinicio devolvido pelo stub. Padrao: energia ligada. Os testes que simulam um
// reinicio sem falta de energia (testes/testes_envio.cpp) trocam o valor.
inline esp_reset_reason_t g_mockResetReason = ESP_RST_POWERON;
inline esp_reset_reason_t esp_reset_reason() { return g_mockResetReason; }
