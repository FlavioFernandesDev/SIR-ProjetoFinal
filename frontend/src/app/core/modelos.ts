// Tipos e valores iguais aos do backend (backend/src/models/Reporte.js).

/** Valores com que o campus começa (backend/src/models/Campus.js). Os atuais vêm do CampusService. */
export const CATEGORIAS_INICIAIS: readonly { nome: string; icone?: string }[] = [
  { nome: 'Wi-Fi', icone: 'wifi' },
  { nome: 'Projetor', icone: 'projetor' },
  { nome: 'Tomada', icone: 'tomada' },
  { nome: 'Casa de banho', icone: 'wc' },
  { nome: 'Ar condicionado', icone: 'ar' },
  { nome: 'Porta', icone: 'porta' },
  { nome: 'Outro' },
];
export const BLOCOS_INICIAIS: readonly string[] = ['A', 'B', 'C'];
/** Em cada bloco. */
export const PISOS_INICIAIS: readonly number[] = [0, 1, 2, 3];

export const ESTADOS = ['Em Revisão', 'Pendente', 'Em Curso', 'Resolvido', 'Rejeitado'] as const;

/** O que a IA pode achar suspeito num reporte. */
export const MOTIVOS_FLAG = [
  'BAD_TITLE',
  'BAD_DESCRIPTION',
  'BAD_PHOTO',
  'BAD_CATEGORY',
  'BAD_LOCATION',
  'INAPPROPRIATE',
] as const;

export type Estado = (typeof ESTADOS)[number];
export type MotivoFlag = (typeof MOTIVOS_FLAG)[number];

export interface Flag {
  motivo: MotivoFlag;
  descricao?: string;
}

export interface Local {
  bloco: string;
  piso: number;
  sala?: string;
}

export interface Reporte {
  id: string;
  titulo: string;
  descricao?: string;
  /** URL da foto no Cloudinary (opcional). */
  foto?: string;
  local: Local;
  categoria: string;
  estado: Estado;
  totalVotos: number;
  /** Só vem quando há sessão iniciada. */
  jaVotei?: boolean;
  /** Se foi o utilizador que o criou: no próprio reporte não se vota. Só vem quando há sessão iniciada. */
  meu?: boolean;
  /** Quantas pessoas guardaram. Só vem para técnicos. */
  totalGuardados?: number;
  /** Se está nos guardados do utilizador. Só vem quando há sessão iniciada. */
  guardado?: boolean;
  /** Só vem para técnicos. Vazia num reporte por aprovar quer dizer que a IA não o conseguiu verificar. */
  flags?: Flag[];
  createdAt: string;
  updatedAt: string;
}

/** Mudança de estado de um reporte. */
export interface EntradaHistorico {
  estado: Estado;
  data: string;
  nota?: string;
  /** Só vem para técnicos: nome do técnico (não vem se foi quem reportou, que é anónimo, ou se foi automático). */
  por?: string;
}

/** Reporte de GET /api/reportes/:id. */
export interface ReporteDetalhe extends Reporte {
  historico: EntradaHistorico[];
}

/** Ordem da lista (?ordem= na API). */
export const ORDENS = ['votos', 'recentes', 'antigos'] as const;
export type Ordem = (typeof ORDENS)[number];

/** Filtros e ordem da lista; uma lista vazia não filtra. */
export interface Filtros {
  categorias: readonly string[];
  estados: readonly Estado[];
  ordem: Ordem;
}

/** Resposta de GET /api/reportes. */
export interface ListaReportes {
  total: number;
  pagina: number;
  limite: number;
  reportes: Reporte[];
}

/** O que os técnicos podem mudar nas Definições. */
export const TIPOS_OPCAO = ['categorias', 'blocos', 'pisos', 'salas'] as const;
export type TipoOpcao = (typeof TIPOS_OPCAO)[number];

/** Uma sala conhecida, para sugerir no formulário (o campo aceita qualquer texto). */
export interface Sala {
  id: string;
  nome: string;
  bloco: string;
  piso: number;
}

/** Resposta de GET /api/campus. */
export interface Campus {
  categorias: { id: string; nome: string; icone?: string }[];
  blocos: { id: string; nome: string }[];
  /** Cada bloco tem os seus. */
  pisos: { id: string; numero: number; bloco: string }[];
  salas: Sala[];
}

/** Corpo para adicionar ou mudar uma opção: número nos pisos, nome nas outras. O bloco e o piso só ao adicionar. */
export interface DadosOpcao {
  nome?: string;
  numero?: number;
  /** Quantos pisos tem um bloco. Num novo contam do R/C; ao mudar, acrescentam-se ou removem-se os de cima. */
  pisos?: number;
  bloco?: string;
  piso?: number;
}

/** Limites iguais aos do backend (Reporte.js, Campus.js e middleware/upload.js). */
export const LIMITES = {
  titulo: { min: 3, max: 100 },
  descricao: { max: 1000 },
  sala: { max: 30 },
  opcao: { max: 30 },
  piso: { min: -5, max: 50 },
  totalPisos: { min: 1, max: 51 },
  fotoBytes: 5 * 1024 * 1024,
  fotoTipos: ['image/jpeg', 'image/png', 'image/webp'],
} as const;

/** Dados do formulário "Reportar" (POST /api/reportes). */
export interface NovoReporte {
  titulo: string;
  descricao?: string;
  categoria: string;
  local: Local;
}
