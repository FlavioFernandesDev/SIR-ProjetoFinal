import { createAnimation, type Animation } from '@ionic/angular';

/**
 * Transição entre páginas: a nova desliza da direita por cima da atual e, ao voltar, sai para a direita.
 * Substitui a do Ionic, que é um fade: a meio viam-se as duas páginas sobrepostas.
 */
export function transicaoPaginas(
  _: HTMLElement,
  opcoes: { enteringEl: HTMLElement; leavingEl?: HTMLElement; direction?: string; duration?: number },
): Animation {
  const { enteringEl, leavingEl, direction, duration } = opcoes;
  const voltar = direction === 'back';
  const entra = createAnimation().addElement(enteringEl).fill('both').beforeRemoveClass('ion-page-invisible');
  const transicao = createAnimation()
    .duration(duration || (voltar ? 240 : 300))
    .easing('cubic-bezier(0.32, 0.72, 0, 1)')
    .addAnimation(entra);

  if (!voltar) {
    entra.fromTo('transform', 'translateX(100%)', 'translateX(0)');
  } else if (leavingEl) {
    transicao.addAnimation(
      createAnimation()
        .addElement(leavingEl)
        .fill('both')
        .fromTo('transform', 'translateX(0)', 'translateX(100%)')
        // Já saiu: esconde-se para não reaparecer antes de o Ionic a remover.
        .onFinish((passo) => {
          if (passo === 1) leavingEl.style.setProperty('display', 'none');
        }),
    );
  }
  return transicao;
}
