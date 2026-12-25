import { DestroyRef, Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';

/**
 * Indicador da opção escolhida numa navegação: desliza de uma opção para a outra.
 * Fica dentro do contentor das opções (com position: absolute e left: 0) e recebe o seletor CSS da escolhida.
 * A duração vem do CSS de quem o usa (transition em transform e width).
 */
@Directive({ selector: '[appIndicador]' })
export class IndicadorDirective {
  readonly escolhida = input.required<string>({ alias: 'appIndicador' });

  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private observada: Element | null | undefined;
  private posicao = '';
  /** As opções podem mudar de tamanho: outra língua, a fonte a carregar, o ecrã a rodar. */
  private readonly tamanhos = new ResizeObserver(() => this.colocar(false));
  /** Ou aparecer e desaparecer, ao entrar e sair da conta. */
  private readonly opcoes = new MutationObserver(() => this.colocar(false));

  constructor() {
    this.elemento.style.opacity = '0';
    afterRenderEffect(() => {
      this.escolhida();
      this.colocar(true);
    });
    inject(DestroyRef).onDestroy(() => {
      this.tamanhos.disconnect();
      this.opcoes.disconnect();
    });
  }

  /** Só desliza quando se escolhe outra opção; nos outros casos salta para o sítio certo. */
  private colocar(deslizar: boolean): void {
    const contentor = this.elemento.parentElement;
    if (!contentor) return;
    const opcao = contentor.querySelector(this.escolhida());
    this.observar(contentor, opcao);

    const { left, width } = opcao?.getBoundingClientRect() ?? { left: 0, width: 0 };
    const estilo = this.elemento.style;
    // Nenhuma escolhida, ou a navegação está escondida.
    if (!width) {
      estilo.opacity = '0';
      this.posicao = '';
      return;
    }

    const x = left - contentor.getBoundingClientRect().left;
    const posicao = `${x} ${width}`;
    if (posicao === this.posicao) return;
    estilo.transition = deslizar && this.posicao ? '' : 'none';
    estilo.transform = `translateX(${x}px)`;
    estilo.width = `${width}px`;
    estilo.opacity = '1';
    this.posicao = posicao;
  }

  private observar(contentor: Element, opcao: Element | null): void {
    if (opcao === this.observada) return;
    if (this.observada === undefined) this.opcoes.observe(contentor, { childList: true });
    this.tamanhos.disconnect();
    this.tamanhos.observe(contentor);
    if (opcao) this.tamanhos.observe(opcao);
    this.observada = opcao;
  }
}
