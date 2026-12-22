import { createAnimation, type Animation } from '@ionic/angular';

/** Distância que a página sobe ao abrir e desce ao fechar (a mesma do Ionic). */
const DESVIO = 'translateY(40px)';
/** Tempo (ms) que a página antiga demora a desaparecer; só depois aparece a nova. */
const SAIDA = 70;

/**
 * A transição do Ionic (a página aparece a subir e, ao voltar, desce), mas a página antiga desaparece logo.
 * Na original as duas ficavam visíveis ao mesmo tempo e os textos sobrepunham-se.
 */
export function transicaoPaginas(
  _: HTMLElement,
  { enteringEl, leavingEl, direction }: { enteringEl: HTMLElement; leavingEl?: HTMLElement; direction?: string },
): Animation {
  const voltar = direction === 'back';
  const transicao = createAnimation();

  const entra = createAnimation()
    .addElement(enteringEl)
    .fill('both')
    .beforeRemoveClass('ion-page-invisible')
    .delay(leavingEl ? SAIDA : 0)
    .duration(voltar ? 130 : 250)
    .easing(voltar ? 'ease-out' : 'cubic-bezier(0.36, 0.66, 0.04, 1)')
    .fromTo('opacity', 0, 1);
  if (!voltar) entra.fromTo('transform', DESVIO, 'translateY(0)');
  transicao.addAnimation(entra);

  if (leavingEl) {
    const sai = createAnimation()
      .addElement(leavingEl)
      .fill('both')
      .duration(SAIDA)
      .easing('linear')
      .fromTo('opacity', 1, 0);
    if (voltar) {
      sai.fromTo('transform', 'translateY(0)', DESVIO);
      // Vai ser removida: esconde-se já, senão voltava a ver-se por um instante no fim da animação.
      sai.onFinish((passo) => {
        if (passo === 1) leavingEl.style.setProperty('display', 'none');
      });
    }
    transicao.addAnimation(sai);
  }
  return transicao;
}
