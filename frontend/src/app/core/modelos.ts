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
export const ESTADOS = ['Pendente', 'Em Análise', 'Resolvido'] as const;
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
  descricao: string;
  /** URL da foto no Cloudinary (opcional). */
  foto?: string;
  local: Local;
  categoria: Categoria;
  estado: Estado;
  totalVotos: number;
  /** Só vem quando há sessão iniciada. */
  jaVotei?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Resposta de GET /api/reportes. */
export interface ListaReportes {
  total: number;
  pagina: number;
  limite: number;
  reportes: Reporte[];
}
