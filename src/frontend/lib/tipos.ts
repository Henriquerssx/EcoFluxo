// Tipos da API do backend (src/backend). Espelham o que /api/visao-geral e /api/saude devolvem.
// Tudo vem do banco. Os alertas são gerados pelo motor do backend a partir da telemetria; os blocos
// de alertas, mapa de ocorrências e reconhecimento aparecem vazios.

export type Nivel = 'critico' | 'atencao' | 'desconectado' | 'normal';
export type Situacao = 'PENDENTE' | 'CONFIRMADO' | 'RESOLVIDO';
export type Comunicacao = 'conectado' | 'desconectado';
export type StatusLeitura = 'STATUS_NORMAL' | 'STATUS_SENSOR_FAULT';

export interface PontoHora {
  rotulo: string;
  valor: number;
  anterior: number;
}

/** Consumo das últimas 24 h (energia em kWh, água em m³). null quando não há leituras. */
export interface Consumo {
  total: number;
  anterior: number;
  variacao: number | null;
  porHora: PontoHora[];
  pico: { rotulo: string; valor: number };
}

/** Uma linha da tabela telemetry, como o painel mostra. */
export interface Leitura {
  id: number;
  dispositivo: string;
  site: string;
  sensor: string;
  medicao: string;
  valor: number;
  unidade: string;
  status: StatusLeitura;
  em: string;
}

export interface Dispositivo {
  id: string;
  codigo: string;
  ativo: string | null;
  codigoAtivo: string | null;
  tipoAtivo: string | null;
  site: string;
  local: string;
  cicloS: number | null;
  ultimoContato: string | null;
  estado: Comunicacao;
}

export interface AlertaPainel {
  id: string;
  titulo: string;
  ativo: string;
  codigo: string;
  site: string;
  nivel: Nivel;
  situacao: Situacao;
  haMin: number;
}

export interface AtivoAtencao {
  id: string;
  codigo: string;
  nome: string;
  tipo: string;
  site: string;
  local: string;
  estado: Nivel;
  leitura: { medicao: string; valor: number; unidade: string } | null;
  ultimaComunicacao: string | null;
  saude: number | null;
  /** Climatização (RN03: prioridade). */
  hvac?: boolean;
  tier1?: boolean;
}

export interface Contagem {
  total: number;
  reconhecidos: number;
}

/** Por que o consumo pode estar vazio: leituras da medição acumulada nas últimas 24 h. */
export interface DiagnosticoMedicao {
  leituras: number;
  falhas: number;
  ultimaValida: string | null;
  ultimaLeitura: string | null;
}

export interface VisaoGeral {
  atualizadoEm: string;
  escopo: string;
  sites: { nome: string; dispositivos: number; alertas: number }[];
  totais: { sites: number; ativos: number; dispositivos: number; conectados: number };
  energia: Consumo | null;
  agua: Consumo | null;
  diagnostico?: { energia: DiagnosticoMedicao; agua: DiagnosticoMedicao };
  alertas: { abertos: number; criticos: number; atencao?: number; pendentes: number; lista: AlertaPainel[] };
  reconhecimento: { todos: Contagem; criticos: Contagem };
  disponibilidade: { percentual: number | null; foraDoNormal: number; desconectados: number };
  mapa: { dias: string[]; linhas: { site: string; contagens: number[] }[] };
  ativosAtencao: AtivoAtencao[];
  leituras24h: { total: number; validas: number; falhas: number };
  ultimasLeituras: Leitura[];
  medicoes: Leitura[];
  dispositivos: Dispositivo[];
  ciclosSemLeitura: number;
}

/* Tela de Ativos (/api/ativos) */
export type GrupoAtivo = 'agua' | 'energia' | 'climatizacao' | 'presenca';

export interface LeituraAtivo {
  medicao: string;
  sensor: string;
  dispositivo: string;
  valor: number;
  unidade: string;
  status: StatusLeitura;
  em: string;
}

export interface AtivoTela {
  id: string;
  codigo: string;
  nome: string;
  tipo: string;
  especialidade: string | null;
  tier1: boolean;
  grupo: GrupoAtivo | null;
  site: string;
  local: string;
  andar: string;
  estado: Nivel;
  ultimaComunicacao: string | null;
  dispositivo: string | null;
  principal: LeituraAtivo | null;
  medicoes: LeituraAtivo[];
  /** Referência: leituras de outros ativos do mesmo local ligadas a este (ar-condicionado: presença e energia). */
  relacionadas: (LeituraAtivo & { ativo: string; codigoAtivo: string })[];
  alertasAbertos: number;
}

export interface Ativos {
  atualizadoEm: string;
  ciclosSemLeitura: number;
  grupos: { chave: GrupoAtivo; nome: string; ativo: string; medicoes: string[] }[];
  ativos: AtivoTela[];
}

/* Central de alertas (/api/alertas) */
export type CategoriaAlerta = 'temperatura' | 'umidade' | 'energia' | 'agua' | 'vazamento' | 'vibracao' | 'comunicacao' | 'aviso' | 'presenca' | 'sensor';

export interface AlertaTela {
  id: string;
  titulo: string;
  mensagem: string;
  categoria?: CategoriaAlerta;
  nomeCategoria?: string;
  resolvidoEm?: string | null;
  ativo: string;
  codigo: string;
  tier1: boolean;
  /** Climatização (RN03: prioridade na lista). */
  hvac?: boolean;
  /** Alerta (falha ou anomalia) ou aviso (informativo). */
  tipo?: 'alerta' | 'aviso';
  predio?: string;
  local: string;
  medicao: string;
  leitura: { valor: number; unidade: string } | null;
  nivel: Nivel;
  situacao: Situacao;
  escalonado: boolean;
  criadoEm: string;
  reconhecidoEm: string | null;
  haMin: number;
}

export interface Alertas {
  atualizadoEm: string;
  dias: number;
  alertas: AlertaTela[];
}

/* Indicadores de consumo do consultor ESG (/api/indicadores) */
/** Indicadores de consumo (/api/indicadores): sem dados operacionais; da conexão, só o resumo. */
export interface Indicadores {
  atualizadoEm: string;
  sites: { nome: string }[];
  energia: Consumo | null;
  agua: Consumo | null;
  diagnostico?: VisaoGeral['diagnostico'];
  leituras24h: VisaoGeral['leituras24h'];
  conexao: { total: number; conectados: number; ultimoContato: string | null };
}

/* Fila de campo do técnico (/api/campo) */
export interface AtivoCampo {
  id: string;
  codigo: string;
  nome: string;
  tipo: string;
  grupo: GrupoAtivo | null;
  site: string;
  local: string;
  andar: string;
  estado: Nivel;
  ultimaComunicacao: string | null;
  principal: LeituraAtivo | null;
  alertasAbertos: number;
}

export interface Campo {
  atualizadoEm: string;
  predios?: string[];
  ciclosSemLeitura: number;
  alertas: AlertaTela[];
  ativos: AtivoCampo[];
}

/* Comparar edifícios do consultor ESG (/api/comparacao) */
/** De onde vem cada número do edifício: ativo, dispositivo, sensor e a última leitura (rastreabilidade). */
export interface FonteConsumo {
  medicao: string;
  ativo: { codigo: string; nome: string } | null;
  dispositivo: string;
  sensor: string | null;
  /** horaOrigem: dispositivo (NTP), reconstruida, estimada, recepcao (à espera da reconstrução) ou legado. */
  ultima: { valor: number; unidade: string; status: 'STATUS_NORMAL' | 'STATUS_SENSOR_FAULT'; em: string; horaOrigem?: string } | null;
  consumo: number | null;
  unidadeConsumo: 'kWh' | 'm³' | null;
  diasComDados: number | null;
}

export interface EdificioComparado {
  nome: string;
  /** Alertas de sustentabilidade (critérios LEED O+M e benchmark), do mais grave ao menos grave. */
  alertas?: AlertaEsg[];
  locais: number;
  dispositivos: number;
  areaM2: number | null;
  ocupantes: number | null;
  /** Origem da área e da ocupação quando vêm da referência de teste do backend, e não do banco. */
  referenciaCadastro?: string | null;
  energiaKwh: number | null;
  aguaM3: number | null;
  emissoesKgCo2e: number | null;
  porDia: { energia: number[] | null; agua: number[] | null };
  diasComDados: { energia: number; agua: number };
  leituras: { total: number; validas: number; falhas: number };
  fontes: FonteConsumo[];
  intensidades: {
    euiKwhM2: number | null; euiAnualKwhM2: number | null; kwhPorOcupante: number | null;
    wuiM3M2: number | null; wuiAnualM3M2: number | null; litrosPorOcupanteDia: number | null;
  };
  qualidade: { validas: number | null; cobertura: number | null };
  motivos: string[];
  notas: { energia: number; agua: number } | null;
  indice: number | null;
  posicao: number | null;
}

/* Alertas de sustentabilidade (critérios LEED O+M) e validação de fatura (consultor) */
export type NivelEsg = 'critico' | 'atencao' | 'aviso';
export interface AlertaEsg { nivel: NivelEsg; criterio: string; titulo: string; detalhe: string }
export interface BenchmarkEsg { euiKwhM2Ano: number | null; aguaLOcupanteDia: number | null; fonte: string | null }
export interface ResultadoFatura {
  edificio: string; tipo: 'energia' | 'agua'; inicio: string; fim: string; dias: number; diasComDados: number;
  unidade: string; quantidade: number; valor: number;
  tarifaEfetiva: number; tarifaContratada: number | null; desvioTarifa: number | null; valorEsperado: number | null;
  medido: number | null; cobertura: number; desvioConsumo: number | null; excedente: number;
  situacao: 'consistente' | 'observacao' | 'conferir' | 'divergente' | 'inconclusiva';
  alertas: { nivel: NivelEsg; codigo: string; titulo: string; detalhe: string }[];
  formulas: string[];
  origemTarifa: 'informada' | 'referencia' | null;
  fonteTarifa?: string | null;
}

export interface Comparacao {
  atualizadoEm: string;
  dias: number;
  inicioDosDias: string[];
  metodologia: { pesos: { energia: number; agua: number }; pontosLeed: { energia: number; agua: number }; metaQualidade: number; fatorEmissaoKgKwh: number | null; fonteFatorEmissao?: string | null; benchmark?: BenchmarkEsg; tarifas?: { energiaKwh: number | null; aguaM3: number | null; fonte: string | null } };
  edificios: EdificioComparado[];
}

/* Ficha técnica do alerta, visão do técnico (/api/campo/alertas/:id) */
export interface NotaTecnica { os: string | null; descricao: string }

export interface FichaAlerta {
  alerta: AlertaTela & { nota: NotaTecnica | null; responsavel?: string | null; enviadoPor?: string | null };
  ativo: {
    codigo: string; nome: string; tipo: string; especialidade: string | null; tier1: boolean;
    edificio: string; local: string; andar: string; dispositivo: string | null; ultimaComunicacao: string | null;
  };
  limiar: { atencao: number | null; critico: number | null; sentido: 'acima' | 'abaixo'; fonte: string } | null;
  leituras: { medicao: string; sensor: string; valor: number; unidade: string; status: StatusLeitura; em: string }[];
  historico: { em: string; texto: string; por: string; detalhe: string | null }[];
  anteriores: { id: string; titulo: string; nivel: Nivel; situacao: Situacao; criadoEm: string; nota: NotaTecnica | null }[];
}

/* Limites de alerta do gestor (/api/limites) */
export type Sentido = 'acima' | 'abaixo';
export interface FaixaLimite { sentido: Sentido; atencao: number | null; critico: number | null; origem?: 'cadastro' | 'padrao'; fonte: string }
export interface LimiteMedicao {
  medicao: string;
  categoria: CategoriaAlerta;
  unidade: string;
  faixas: FaixaLimite[];
  ackMin: number;
  supressaoMin: number;
  cadastrado: boolean;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
  padrao: FaixaLimite[];
}
export interface AtivoLimites { id: string; codigo: string; nome: string; grupo: string; local: string; medicoes: LimiteMedicao[] }
export interface Limites { atualizadoEm: string; ativos: AtivoLimites[] }
export interface DadosLimite { sentido: Sentido; atencao: number | null; critico: number | null; ackMin: number; supressaoMin: number }
export interface DadosAviso { ativoId: string; nivel: 'atencao' | 'critico'; titulo: string; mensagem: string }
