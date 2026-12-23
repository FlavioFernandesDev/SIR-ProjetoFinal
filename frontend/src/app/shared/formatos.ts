import type { Traduzir } from '../core/idioma.service';
import type { Local } from '../core/modelos';

const UNIDADES: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** "há 2 dias", "há 3 horas", "agora", no idioma indicado (ex.: 'pt-PT'). */
export function haQuantoTempo(data: string | Date, locale: string, agora: Date = new Date()): string {
  const tempoRelativo = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const segundos = Math.round((new Date(data).getTime() - agora.getTime()) / 1000);
  for (const [unidade, duracao] of UNIDADES) {
    if (Math.abs(segundos) >= duracao) {
      return tempoRelativo.format(Math.round(segundos / duracao), unidade);
    }
  }
  return tempoRelativo.format(0, 'second');
}

/** "Piso 2" (o piso 0 é o "R/C"). */
export function textoPiso(piso: number, t: Traduzir): string {
  return piso === 0 ? t('local.rc') : t('local.piso', { piso });
}

/** "Bloco A, Piso 2, A.2.1" */
export function textoLocal(local: Local, t: Traduzir): string {
  return [t('local.bloco', { bloco: local.bloco }), textoPiso(local.piso, t), local.sala].filter(Boolean).join(', ');
}

/**
 * Pede ao Cloudinary uma versão da foto já cortada e comprimida para o cartão
 * (em vez da foto original, que pode ter vários MB). Outros URLs ficam iguais.
 */
export function fotoParaCartao(url: string, largura = 800): string {
  return transformarFoto(url, `c_fill,g_auto,w_${largura},h_${Math.round((largura * 9) / 16)}`);
}

/** Foto comprimida mas sem cortes, para a página da avaria. */
export function fotoInteira(url: string, largura = 1200): string {
  return transformarFoto(url, `c_limit,w_${largura}`);
}

/** Foto de perfil: quadrada e centrada na cara, se houver. */
export function fotoQuadrada(url: string, lado = 256): string {
  return transformarFoto(url, `c_fill,g_face,w_${lado},h_${lado}`);
}

function transformarFoto(url: string, transformacao: string): string {
  const marcador = '/image/upload/';
  if (!url.includes('res.cloudinary.com') || !url.includes(marcador)) return url;
  return url.replace(marcador, `${marcador}${transformacao},q_auto,f_auto/`);
}

/** Para pesquisar sem ligar a maiúsculas nem acentos ("análise" = "analise"). */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
