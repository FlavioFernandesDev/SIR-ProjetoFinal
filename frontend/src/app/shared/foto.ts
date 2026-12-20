import { LIMITES } from '../core/modelos';

/** Lado maior da foto depois de reduzida (chega para ver a avaria e poupa dados móveis). */
const LADO_MAXIMO = 1920;
/** Fotos mais pequenas do que isto já vão como estão. */
const BYTES_SEM_REDUZIR = 1.5 * 1024 * 1024;

/** Valida o tipo da foto escolhida. Devolve a mensagem de erro, ou null se estiver bem. */
export function erroTipoFoto(ficheiro: File): string | null {
  return (LIMITES.fotoTipos as readonly string[]).includes(ficheiro.type)
    ? null
    : 'A foto tem de ser JPG, PNG ou WebP.';
}

/** Valida o tamanho (depois de reduzida). Devolve a mensagem de erro, ou null. */
export function erroTamanhoFoto(ficheiro: File): string | null {
  return ficheiro.size > LIMITES.fotoBytes ? 'A foto não pode ter mais de 5 MB.' : null;
}

/**
 * Reduz fotos grandes do telemóvel para JPEG com no máximo 1920px no lado maior.
 * Se não for preciso, ou se o browser não conseguir, devolve a foto original.
 */
export async function reduzirFoto(ficheiro: File): Promise<File> {
  if (ficheiro.size <= BYTES_SEM_REDUZIR || typeof createImageBitmap !== 'function') return ficheiro;
  try {
    const imagem = await createImageBitmap(ficheiro, { imageOrientation: 'from-image' });
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(imagem.width * escala);
    canvas.height = Math.round(imagem.height * escala);
    canvas.getContext('2d')?.drawImage(imagem, 0, 0, canvas.width, canvas.height);
    imagem.close();

    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85));
    if (!blob || blob.size >= ficheiro.size) return ficheiro;
    const nome = ficheiro.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], nome, { type: 'image/jpeg' });
  } catch {
    return ficheiro;
  }
}
