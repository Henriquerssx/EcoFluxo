// Consolidação das leituras por ativo (RF02): cada medição publicada pelo ESP32 da bancada pertence a
// um ativo predial, conforme os sensores reais da montagem (documentação, seção 3.4.3). São quatro
// ativos separados, cada um com os seus sensores:
//   - Caixa d'água: vazão e volume (YF-S201 invasivo ou TUF-2000M ultrassônico) e vazamento (sensor no piso, junto ao sistema de água);
//   - Caixa de energia: corrente (SCT-013), tensão (ZMPT101B), potência e energia acumulada;
//   - Ar-condicionado: temperatura e umidade do ambiente (AHT10) e vibração da carcaça (MPU-6050);
//   - Presença de pessoas: passagens (VL53L0X).
// O ar-condicionado se relaciona com a presença de pessoas e com o consumo de energia: o detalhe dele
// mostra essas leituras como referência (relacionadas), mas elas continuam gravadas no ativo de origem.
// O ativo é procurado no mesmo local do dispositivo, pelo tipo (asset_type) ou pela especialidade
// (specialty) cadastrados. Sem ativo correspondente, a leitura fica no ativo do próprio dispositivo.

export const GRUPOS = {
  agua: {
    nome: 'Água',
    ativo: "Caixa d'água",
    // velocidade_fluxo e qualidade_sinal: medidor ultrassônico TUF-2000M (#218, models/sensoresAgua.js).
    medicoes: ['vazao_instantanea', 'velocidade_fluxo', 'qualidade_sinal', 'volume_periodo', 'volume_acumulado', 'sinal_vazamento', 'vazamento_detectado'],
    principal: 'vazao_instantanea',
    relacionadas: [],
    casa: /CAIXA_?D?_?AGUA|RESERVAT|HIDRO|AGUA|BOMBA|HIDRAUL/i,
  },
  energia: {
    nome: 'Energia',
    ativo: 'Caixa de energia',
    medicoes: ['corrente_rms', 'tensao_rms', 'potencia_ativa', 'energia_acumulada'],
    principal: 'potencia_ativa',
    relacionadas: [],
    casa: /QUADRO|ELETR|ENERGIA/i,
  },
  climatizacao: {
    nome: 'Climatização',
    ativo: 'Ar-condicionado',
    // Vibração (MPU-6050): na carcaça de motores e compressores de climatização (documentação, Tabela 10).
    medicoes: ['temperatura_ambiente', 'umidade_relativa', 'vibracao_rms', 'vibracao_rms_x', 'vibracao_rms_y', 'vibracao_rms_z'],
    principal: 'temperatura_ambiente',
    // Referência: presença de pessoas no ambiente e consumo de energia (lidos nos ativos de origem).
    relacionadas: ['passagens', 'potencia_ativa', 'energia_acumulada'],
    casa: /HVAC|CHILLER|AR_?COND|CLIMA/i,
  },
  presenca: {
    nome: 'Presença',
    ativo: 'Presença de pessoas',
    medicoes: ['passagens'],
    principal: 'passagens',
    relacionadas: [],
    casa: /PRESEN|OCUPA|PESSOA/i,
  },
};

const GRUPO_DA_MEDICAO = new Map(Object.entries(GRUPOS).flatMap(([g, def]) => def.medicoes.map(m => [m, g])));

/** Grupo (agua, energia, climatizacao, presenca) de uma medição; null se não for uma medição conhecida. */
export const grupoDaMedicao = tipo => GRUPO_DA_MEDICAO.get(tipo) ?? null;

/** Grupo de um ativo, pelo tipo ou pela especialidade cadastrados; null se não casar com nenhum. */
export function grupoDoAtivo(ativo) {
  const texto = (ativo?.asset_type ?? '') + ' ' + (ativo?.specialty ?? '');
  for (const [g, def] of Object.entries(GRUPOS)) if (def.casa.test(texto)) return g;
  return null;
}

/**
 * Ativo que recebe a leitura: o ativo do grupo da medição no local do dispositivo; senão, o ativo do
 * próprio dispositivo.
 * @param {string} tipoMedicao
 * @param {{ asset_id: string|null, location_id: string|null }} dispositivo
 * @param {Array<{ id: string, location_id: string|null, asset_type: string, specialty?: string }>} ativos
 * @param {Map<string, object>} [ativoPorId]
 */
export function ativoDaLeitura(tipoMedicao, dispositivo, ativos, ativoPorId) {
  const grupo = grupoDaMedicao(tipoMedicao);
  if (!grupo) return dispositivo.asset_id ?? null;
  const local = dispositivo.location_id ?? ativoPorId?.get(dispositivo.asset_id)?.location_id ?? null;
  const doLocal = ativos.filter(a => !local || a.location_id === local);
  const alvo = doLocal.find(a => grupoDoAtivo(a) === grupo);
  return alvo?.id ?? dispositivo.asset_id ?? null;
}
