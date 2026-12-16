// Dados mínimos (inventados só para o teste) para renderizar cada tela com conteúdo nos testes de
// acessibilidade. Seguem os tipos de lib/tipos.ts; nada daqui aparece na plataforma.
import type { Usuario } from '@/lib/sessao';
import type {
  Alertas, AlertaTela, Ativos, Campo, Comparacao, Consumo, ConsolidadoAgua, Fechamentos, FichaAlerta, Indicadores,
  Leitura, Limites, LuzAlerta, SensoresAgua, VisaoGeral,
} from '@/lib/tipos';

const AGORA = new Date('2026-12-16T12:00:00Z');
const iso = (minAtras = 0) => new Date(AGORA.getTime() - minAtras * 60000).toISOString();

export const USUARIOS: Record<'gestor' | 'consultor' | 'tecnico', Usuario> = {
  gestor: { id: 'u1', nome: 'Juliana Prado', email: 'juliana@exemplo.com', perfil: 'gestor', nomePerfil: 'Gestor(a) de facilities', iniciais: 'JP', expiraEm: iso(-600) },
  consultor: { id: 'u2', nome: 'Pedro Lima', email: 'pedro@exemplo.com', perfil: 'consultor', nomePerfil: 'Consultor(a) de sustentabilidade ESG', iniciais: 'PL', expiraEm: iso(-600) },
  tecnico: { id: 'u3', nome: 'Marcos Souza', email: 'marcos@exemplo.com', perfil: 'tecnico', nomePerfil: 'Técnico(a) de manutenção', iniciais: 'MS', expiraEm: iso(-600), predios: ['Bancada de testes'] },
};

const consumo = (base: number): Consumo => ({
  total: base * 24, anterior: base * 22, variacao: 9.1,
  porHora: Array.from({ length: 24 }, (_, h) => ({ rotulo: String(h).padStart(2, '0') + 'h', valor: base * (1 + Math.sin(h / 4) / 2), anterior: base })),
  pico: { rotulo: '06h', valor: base * 1.5 },
});

const leitura = (id: number, medicao: string, valor: number, unidade: string): Leitura => ({
  id, dispositivo: 'ESP32-01', site: 'Bancada de testes', sensor: 'S' + id, medicao, valor, unidade, status: 'STATUS_NORMAL', em: iso(1),
});

const alerta = (id: string, nivel: AlertaTela['nivel'], situacao: AlertaTela['situacao'], extra: Partial<AlertaTela> = {}): AlertaTela => ({
  id, titulo: 'Temperatura acima do limite (ESP32-01)', mensagem: 'Leitura de 31 °C acima do limite de 28 °C.', categoria: 'temperatura',
  ativo: 'Ar-condicionado sala 1', codigo: 'HVAC-01', tier1: true, hvac: true, tipo: 'alerta', predio: 'Bancada de testes', local: 'Sala 1',
  medicao: 'temperatura', leitura: { valor: 31, unidade: '°C' }, nivel, situacao, escalonado: false, criadoEm: iso(12), reconhecidoEm: null,
  haMin: 12, escalonaEm: situacao === 'PENDENTE' ? iso(-18) : null, ...extra,
});

export const ALERTAS_LISTA: AlertaTela[] = [
  alerta('a1', 'critico', 'PENDENTE'),
  alerta('a2', 'atencao', 'CONFIRMADO', { categoria: 'sensor', medicao: 'falha_sensor', titulo: 'Falha no sensor de vazão' }),
  alerta('a3', 'atencao', 'RESOLVIDO', { tipo: 'aviso', categoria: 'aviso', titulo: 'Verificar filtro', resolvidoEm: iso(2) }),
];

export const VISAO: VisaoGeral = {
  atualizadoEm: iso(), escopo: 'all',
  sites: [{ nome: 'Bancada de testes', dispositivos: 2, alertas: 2 }],
  totais: { sites: 1, ativos: 3, dispositivos: 2, conectados: 1 },
  energia: consumo(0.4), agua: consumo(0.2),
  alertas: {
    abertos: 2, criticos: 1, atencao: 1, pendentes: 1,
    lista: [
      { id: 'a1', titulo: 'Temperatura acima do limite', ativo: 'Ar-condicionado sala 1', codigo: 'HVAC-01', site: 'Bancada de testes', nivel: 'critico', situacao: 'PENDENTE', haMin: 12 },
      { id: 'a2', titulo: 'Falha no sensor de vazão', ativo: 'Hidrômetro', codigo: 'HIDRO-01', site: 'Bancada de testes', nivel: 'atencao', situacao: 'CONFIRMADO', haMin: 40 },
    ],
  },
  reconhecimento: { todos: { total: 4, reconhecidos: 3 }, criticos: { total: 1, reconhecidos: 0 } },
  disponibilidade: { percentual: 92, foraDoNormal: 1, desconectados: 1 },
  mapa: { dias: ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16'], linhas: [{ site: 'Bancada de testes', contagens: [0, 1, 0, 2, 0, 0, 1] }] },
  ativosAtencao: [
    { id: 't1', codigo: 'HVAC-01', nome: 'Ar-condicionado sala 1', tipo: 'HVAC', site: 'Bancada de testes', local: 'Sala 1', estado: 'critico', leitura: { medicao: 'temperatura', valor: 31, unidade: '°C' }, ultimaComunicacao: iso(1), saude: 62, hvac: true, tier1: true },
    { id: 't2', codigo: 'HIDRO-01', nome: 'Hidrômetro', tipo: 'HIDROMETRO', site: 'Bancada de testes', local: 'Copa', estado: 'desconectado', leitura: null, ultimaComunicacao: iso(90), saude: null },
  ],
  leituras24h: { total: 8640, validas: 8600, falhas: 40 },
  ultimasLeituras: [leitura(1, 'temperatura', 31, '°C'), leitura(2, 'corrente', 2.4, 'A')],
  medicoes: [leitura(1, 'temperatura', 31, '°C'), leitura(2, 'corrente', 2.4, 'A'), leitura(3, 'vazao', 3.1, 'L/min')],
  dispositivos: [
    { id: 'd1', codigo: 'ESP32-01', ativo: 'Ar-condicionado sala 1', codigoAtivo: 'HVAC-01', tipoAtivo: 'HVAC', site: 'Bancada de testes', local: 'Sala 1', cicloS: 10, ultimoContato: iso(1), estado: 'conectado' },
    { id: 'd2', codigo: 'ESP32-02', ativo: 'Hidrômetro', codigoAtivo: 'HIDRO-01', tipoAtivo: 'HIDROMETRO', site: 'Bancada de testes', local: 'Copa', cicloS: 10, ultimoContato: iso(90), estado: 'desconectado' },
  ],
  ciclosSemLeitura: 3,
};

const leituraAtivo = (medicao: string, valor: number, unidade: string) => ({ medicao, sensor: 'S1', dispositivo: 'ESP32-01', valor, unidade, status: 'STATUS_NORMAL' as const, em: iso(1) });

export const ATIVOS: Ativos = {
  atualizadoEm: iso(), ciclosSemLeitura: 3,
  grupos: [
    { chave: 'climatizacao', nome: 'Climatização', ativo: 'HVAC-01', medicoes: ['temperatura'] },
    { chave: 'agua', nome: 'Água', ativo: 'HIDRO-01', medicoes: ['vazao'] },
  ],
  ativos: [
    {
      id: 't1', codigo: 'HVAC-01', nome: 'Ar-condicionado sala 1', tipo: 'HVAC', especialidade: 'Climatização', tier1: true, grupo: 'climatizacao',
      site: 'Bancada de testes', local: 'Sala 1', andar: '1º', estado: 'critico', ultimaComunicacao: iso(1), dispositivo: 'ESP32-01',
      principal: leituraAtivo('temperatura', 31, '°C'), medicoes: [leituraAtivo('temperatura', 31, '°C')], relacionadas: [], alertasAbertos: 1,
    },
    {
      id: 't2', codigo: 'HIDRO-01', nome: 'Hidrômetro', tipo: 'HIDROMETRO', especialidade: null, tier1: false, grupo: 'agua',
      site: 'Bancada de testes', local: 'Copa', andar: 'Térreo', estado: 'normal', ultimaComunicacao: iso(1), dispositivo: 'ESP32-02',
      principal: leituraAtivo('vazao', 3.1, 'L/min'), medicoes: [leituraAtivo('vazao', 3.1, 'L/min')], relacionadas: [], alertasAbertos: 0,
    },
  ],
};

export const ALERTAS: Alertas = { atualizadoEm: iso(), dias: 30, alertas: ALERTAS_LISTA };

export const INDICADORES: Indicadores = {
  atualizadoEm: iso(), sites: [{ nome: 'Bancada de testes' }], energia: consumo(0.4), agua: consumo(0.2),
  leituras24h: { total: 8640, validas: 8600, falhas: 40 }, conexao: { total: 2, conectados: 1, ultimoContato: iso(1) },
};

export const CAMPO: Campo = {
  atualizadoEm: iso(), predios: ['Bancada de testes'], ciclosSemLeitura: 3, alertas: ALERTAS_LISTA.slice(0, 2),
  ativos: [{ id: 't1', codigo: 'HVAC-01', nome: 'Ar-condicionado sala 1', tipo: 'HVAC', grupo: 'climatizacao', site: 'Bancada de testes', local: 'Sala 1', andar: '1º', estado: 'critico', ultimaComunicacao: iso(1), principal: leituraAtivo('temperatura', 31, '°C'), alertasAbertos: 1 }],
};

export const FICHA: FichaAlerta = {
  atualizadoEm: iso(),
  alerta: { ...ALERTAS_LISTA[0], nota: null, responsavel: null, enviadoPor: null },
  ativo: { codigo: 'HVAC-01', nome: 'Ar-condicionado sala 1', tipo: 'HVAC', especialidade: 'Climatização', tier1: true, edificio: 'Bancada de testes', local: 'Sala 1', andar: '1º', dispositivo: 'ESP32-01', ultimaComunicacao: iso(1) },
  limiar: { atencao: 26, critico: 28, sentido: 'acima', fonte: 'cadastro' },
  leituras: [{ medicao: 'temperatura', sensor: 'S1', valor: 31, unidade: '°C', status: 'STATUS_NORMAL', em: iso(1) }],
  historico: [{ em: iso(12), texto: 'Alerta aberto', por: 'Sistema', detalhe: null }],
  anteriores: [],
};

export const COMPARACAO: Comparacao = {
  atualizadoEm: iso(), dias: 7, inicioDosDias: Array.from({ length: 7 }, (_, i) => iso(1440 * (7 - i))),
  metodologia: {
    pesos: { energia: 0.6, agua: 0.4 }, pontosLeed: { energia: 20, agua: 15 }, metaQualidade: 0.9, fatorEmissaoKgKwh: 0.0385, fonteFatorEmissao: 'MCTI',
    benchmark: { euiKwhM2Ano: 150, aguaLOcupanteDia: 50, fonte: 'Referência' }, tarifas: { energiaKwh: 0.9, aguaM3: 12, fonte: 'Referência' },
  },
  edificios: [{
    nome: 'Bancada de testes', alertas: [{ nivel: 'atencao', criterio: 'EA', titulo: 'Consumo acima da referência', detalhe: 'EUI 12% acima.' }],
    locais: 2, dispositivos: 2, areaM2: 120, ocupantes: 10, referenciaCadastro: null, energiaKwh: 64, aguaM3: 3.2, emissoesKgCo2e: 2.4,
    porDia: { energia: [9, 9, 10, 8, 9, 10, 9], agua: [0.4, 0.5, 0.4, 0.5, 0.5, 0.4, 0.5] }, diasComDados: { energia: 7, agua: 7 },
    leituras: { total: 60000, validas: 59800, falhas: 200 },
    fontes: [{ medicao: 'energia_acumulada', ativo: { codigo: 'QD-01', nome: 'Quadro' }, dispositivo: 'ESP32-01', sensor: 'S2', ultima: { valor: 120, unidade: 'kWh', status: 'STATUS_NORMAL', em: iso(1) }, consumo: 64, unidadeConsumo: 'kWh', diasComDados: 7 }],
    intensidades: { euiKwhM2: 0.53, euiAnualKwhM2: 27.8, kwhPorOcupante: 6.4, wuiM3M2: 0.03, wuiAnualM3M2: 1.4, litrosPorOcupanteDia: 45.7 },
    qualidade: { validas: 0.99, cobertura: 1 }, motivos: [], notas: { energia: 80, agua: 70 }, indice: 76, posicao: 1,
  }],
};

export const FECHAMENTOS: Fechamentos = {
  referencia: '2026-12-15', proximoFechamento: iso(-720), persistido: true,
  metodologia: { janela: '00:00–23:59 BRT', regra: 'Diferença do acumulado', fatorEmissaoKgKwh: 0.0385, fonteEmissao: 'MCTI', tarifaEnergia: 0.9, tarifaAgua: 12, fonteTarifas: 'Referência' },
  fechamentos: [{
    dia: '2026-12-15', fechadoEm: iso(700),
    total: { energiaKwh: 9.2, aguaM3: 0.45, emissaoKg: 0.35, custoEnergia: 8.28, custoAgua: 5.4 }, completo: { energia: true, agua: true },
    edificios: [{ nome: 'Bancada de testes', dispositivos: 2, completo: { energia: true, agua: true }, energiaKwh: 9.2, aguaM3: 0.45, emissaoKg: 0.35, custoEnergia: 8.28, custoAgua: 5.4 }],
  }],
};

export const SENSORES_AGUA: SensoresAgua = {
  perfis: [{ id: 'YF-S201', nome: 'YF-S201', tipo: 'invasivo', titulo: 'Sensor de vazão invasivo', descricao: 'Turbina na tubulação.', medicoes: ['vazao'], acumuladoNoMedidor: false, qualidadeMinima: null }],
  dispositivos: [{ dispositivo: 'ESP32-02', perfil: null, identificadoPor: 'sensor_id', sensorIdRecebido: 'YF-S201', desde: iso(1000), perfilAnterior: null, ultimaLeitura: iso(1), medicoes: { vazao: { valor: 3.1, unidade: 'L/min', status: 'STATUS_NORMAL', em: iso(1) } }, ultimoMinuto: { litros: 3.1, ciclos: 6 } }],
  pendentes: [], persistido: true,
};

export const CONSOLIDADO_AGUA: ConsolidadoAgua = { dias: 7, desde: iso(10080), geradoEm: iso(), origem: 'banco', grupos: [] };

export const LIMITES: Limites = {
  atualizadoEm: iso(),
  ativos: [{
    id: 't1', codigo: 'HVAC-01', nome: 'Ar-condicionado sala 1', grupo: 'climatizacao', local: 'Sala 1',
    medicoes: [{
      medicao: 'temperatura', categoria: 'temperatura', unidade: '°C', faixas: [{ sentido: 'acima', atencao: 26, critico: 28, origem: 'cadastro', fonte: 'cadastro' }],
      ackMin: 30, supressaoMin: 10, cadastrado: true, atualizadoEm: iso(5000), atualizadoPor: 'Juliana Prado',
      padrao: [{ sentido: 'acima', atencao: 27, critico: 30, origem: 'padrao', fonte: 'ASHRAE' }],
    }],
  }],
};

export const LUZ: LuzAlerta = {
  dispositivos: [{ dispositivo: 'ESP32-01', ativo: 'Ar-condicionado sala 1', topico: 'ecofluxo/esp32-01', ultimaComunicacao: iso(1), comunicando: true, automatico: 'ligar', alertasAbertos: 1, ultimoComando: null, ultimoToque: null }],
};

/** Respostas da API por rota (prefixo). O que não estiver aqui responde 404. */
export function rotas(perfil: keyof typeof USUARIOS): [RegExp, unknown][] {
  return [
    [/^\/api\/auth\/sessao/, { usuario: USUARIOS[perfil] }],
    [/^\/api\/visao-geral/, VISAO],
    [/^\/api\/ativos/, ATIVOS],
    [/^\/api\/alertas\/[^/]+$/, FICHA],
    [/^\/api\/alertas/, ALERTAS],
    [/^\/api\/indicadores/, INDICADORES],
    [/^\/api\/campo\/alertas\/[^/]+$/, FICHA],
    [/^\/api\/campo/, CAMPO],
    [/^\/api\/comparacao/, COMPARACAO],
    [/^\/api\/fechamentos/, FECHAMENTOS],
    [/^\/api\/sensores-agua\/consolidado/, CONSOLIDADO_AGUA],
    [/^\/api\/sensores-agua/, SENSORES_AGUA],
    [/^\/api\/limites/, LIMITES],
    [/^\/api\/luz-alerta/, LUZ],
  ];
}
