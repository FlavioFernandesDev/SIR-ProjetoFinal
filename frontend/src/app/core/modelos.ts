// Tipos e valores iguais aos do backend (backend/src/models/Reporte.js).

export const CATEGORIAS = [
  'Wi-Fi',
  'Projetor',
  'Tomada',
  'Casa de banho',
  'Ar condicionado',
  'Porta',
  'Outro',
] as const;
export const ESTADOS = ['Em Revisão', 'Pendente', 'Em Curso', 'Resolvido'] as const;
export const BLOCOS = ['A', 'B', 'C'] as const;

export type Categoria = (typeof CATEGORIAS)[number];
export type Estado = (typeof ESTADOS)[number];
export type Bloco = (typeof BLOCOS)[number];

export interface Local {
  bloco: Bloco;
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
  categoria: Categoria;
  estado: Estado;
  totalVotos: number;
  /** Só vem quando há sessão iniciada. */
  jaVotei?: boolean;
  /** Quantas pessoas guardaram. */
  totalGuardados?: number;
  /** Se está nos guardados do utilizador. Só vem quando há sessão iniciada. */
  guardado?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Mudança de estado de um reporte. */
export interface EntradaHistorico {
  estado: Estado;
  data: string;
  nota?: string;
  /** Nome do técnico (não vem se foi quem reportou, que é anónimo). */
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
  categorias: readonly Categoria[];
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

export const PISOS = [0, 1, 2, 3] as const;

/** Limites iguais aos do backend (Reporte.js e middleware/upload.js). */
export const LIMITES = {
  titulo: { min: 3, max: 100 },
  descricao: { max: 1000 },
  sala: { max: 30 },
  fotoBytes: 5 * 1024 * 1024,
  fotoTipos: ['image/jpeg', 'image/png', 'image/webp'],
} as const;

/** Dados do formulário "Reportar" (POST /api/reportes). */
export interface NovoReporte {
  titulo: string;
  descricao?: string;
  categoria: Categoria;
  local: Local;
}
