import { mdTransitionAnimation, type Animation } from '@ionic/angular';

/**
 * O fade do Ionic nos dois sentidos: a página nova aparece sempre por cima da atual.
 * No original, ao voltar, era a página antiga que ficava por cima a desaparecer.
 */
export function transicaoPaginas(base: HTMLElement, opcoes: Parameters<typeof mdTransitionAnimation>[1]): Animation {
  const animacao = mdTransitionAnimation(base, { ...opcoes, direction: 'forward' });
  // Ao voltar, o Ionic põe a página nova por baixo (99); a antiga tem 100. Volta a ser definido em cada transição.
  return opcoes.direction === 'back' ? animacao.beforeStyles({ 'z-index': 101 }) : animacao;
}
