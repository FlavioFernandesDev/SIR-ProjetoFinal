import type { Local } from '../core/modelos';

const tempoRelativo = new Intl.RelativeTimeFormat('pt-PT', { numeric: 'auto' });

const UNIDADES: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** "há 2 dias", "há 3 horas", "agora". */
export function haQuantoTempo(data: string | Date, agora: Date = new Date()): string {
  const segundos = Math.round((new Date(data).getTime() - agora.getTime()) / 1000);
  for (const [unidade, duracao] of UNIDADES) {
    if (Math.abs(segundos) >= duracao) {
      return tempoRelativo.format(Math.round(segundos / duracao), unidade);
    }
  }
  return 'agora';
}

/** "Bloco A · Piso 2 · A.2.1" (o piso 0 é o "R/C"). */
export function textoLocal(local: Local): string {
  const piso = local.piso === 0 ? 'R/C' : `Piso ${local.piso}`;
  return [`Bloco ${local.bloco}`, piso, local.sala].filter(Boolean).join(' · ');
}

/**
 * Pede ao Cloudinary uma versão da foto já cortada e comprimida para o cartão
 * (em vez da foto original, que pode ter vários MB). Outros URLs ficam iguais.
 */
export function fotoParaCartao(url: string, largura = 800): string {
  const marcador = '/image/upload/';
  if (!url.includes('res.cloudinary.com') || !url.includes(marcador)) return url;
  const altura = Math.round((largura * 9) / 16);
  return url.replace(marcador, `${marcador}c_fill,g_auto,w_${largura},h_${altura},q_auto,f_auto/`);
}

/** Para pesquisar sem ligar a maiúsculas nem acentos ("análise" = "analise"). */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
