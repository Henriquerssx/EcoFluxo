// Central de alertas e avisos (RF08, RN03, RN08, RNF02): leitura espúria, prioridade e entrega por perfil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIMITES_FISICOS, avaliar, leituraEspuria, limiaresPara, limiteFisicoPara } from '../models/regrasAlerta.js';
import { prioridade, tipoDoAlerta } from '../models/alerta.js';
import { podeReceber } from '../services/eventosService.js';

const hvac = { id: 'ar', asset_type: 'HVAC', specialty: 'climatizacao', location_id: 'l1' };
const quadro = { id: 'q', asset_type: 'QUADRO_ELETRICO', specialty: 'eletrica', location_id: 'l1' };

test('RN08: valor impossível é espúrio (vira falha de sensor e não gera alerta)', () => {
  assert.equal(leituraEspuria(150, limiteFisicoPara(hvac, 'temperatura_ambiente')), true, '150 °C passa do AHT10 (85 °C)');
  assert.equal(leituraEspuria(-60, limiteFisicoPara(hvac, 'temperatura_ambiente')), true);
  assert.equal(leituraEspuria(31, limiteFisicoPara(hvac, 'temperatura_ambiente')), false, '31 °C é real: vira alerta, não falha');
  assert.equal(leituraEspuria(120, limiteFisicoPara(hvac, 'umidade_relativa')), true, 'umidade acima de 100 %');
  assert.equal(leituraEspuria(500, limiteFisicoPara(quadro, 'corrente_rms')), true, 'SCT-013 mede até 100 A');
  assert.equal(leituraEspuria(-1, limiteFisicoPara(quadro, 'energia_acumulada')), true);
  assert.equal(leituraEspuria(1e9, limiteFisicoPara(quadro, 'energia_acumulada')), false, 'acumulado sem teto');
  assert.equal(leituraEspuria(NaN, [0, 1]), true);
  // O cadastro da gestão (asset_thresholds) troca a faixa física padrão.
  const cad = [{ asset_type: 'HVAC', location_id: 'l1', tipo_medicao: 'temperatura_ambiente', min_physical_limit: 0, max_physical_limit: 50 }];
  assert.deepEqual(limiteFisicoPara(hvac, 'temperatura_ambiente', cad), [0, 50]);
  assert.equal(leituraEspuria(60, limiteFisicoPara(hvac, 'temperatura_ambiente', cad)), true);
  // Sem a faixa física, 150 °C seria Crítico: por isso a ingestão rotula antes de o motor avaliar.
  assert.equal(avaliar(150, limiaresPara(hvac, 'temperatura_ambiente')).severidade, 'Crítico');
  assert.ok(Object.keys(LIMITES_FISICOS).length >= 10);
});

test('Alertas x avisos e prioridade na lista: Crítico, depois HVAC (RN03), depois Tier 1 (RNF02)', () => {
  assert.equal(tipoDoAlerta('temperatura_ambiente'), 'alerta');
  assert.equal(tipoDoAlerta('vazamento_detectado'), 'alerta');
  assert.equal(tipoDoAlerta('comunicacao'), 'aviso', 'sensor desconectado é aviso');
  assert.equal(tipoDoAlerta('aviso'), 'aviso');
  const lista = [
    { id: 'agua-atencao', nivel: 'atencao', hvac: false, tier1: true },
    { id: 'hvac-atencao', nivel: 'atencao', hvac: true, tier1: true },
    { id: 'presenca-atencao', nivel: 'atencao', hvac: false, tier1: false },
    { id: 'energia-critico', nivel: 'critico', hvac: false, tier1: false },
    { id: 'hvac-critico', nivel: 'critico', hvac: true, tier1: true },
  ].sort(prioridade);
  assert.deepEqual(lista.map(x => x.id), ['hvac-critico', 'energia-critico', 'hvac-atencao', 'agua-atencao', 'presenca-atencao']);
  const comAviso = [{ id: 'aviso-hvac', nivel: 'critico', tipo: 'aviso', hvac: true, tier1: true }, { id: 'falha-agua', nivel: 'critico', tipo: 'alerta', hvac: false, tier1: true }].sort(prioridade);
  assert.deepEqual(comAviso.map(x => x.id), ['falha-agua', 'aviso-hvac'], 'falha antes de aviso na mesma severidade');
});

test('Entrega em tempo real: gestor vê tudo, técnico só o prédio dele, consultor não recebe alertas', () => {
  const alerta = { id: 'a', titulo: 'Temperatura alta', predio: 'Bancada de testes' };
  assert.equal(podeReceber({ perfil: 'gestor', predios: [] }, 'alerta', alerta), true);
  assert.equal(podeReceber({ perfil: 'tecnico', predios: ['Bancada de testes'] }, 'alerta', alerta), true);
  assert.equal(podeReceber({ perfil: 'tecnico', predios: ['Outro prédio'] }, 'alerta', alerta), false);
  assert.equal(podeReceber({ perfil: 'consultor', predios: [] }, 'alerta', alerta), false);
  assert.equal(podeReceber({ perfil: 'consultor', predios: [] }, 'telemetria', { gravadas: 3 }), true, 'leitura nova atualiza os indicadores');
});
