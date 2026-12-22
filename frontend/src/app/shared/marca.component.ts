import { Component, computed, inject } from '@angular/core';

import { TemaService } from '../core/tema.service';

/** Logo + nome da app, para o canto superior esquerdo dos ecrãs. */
@Component({
  selector: 'app-marca',
  template: `
    <img class="logo" [src]="logo()" alt="" width="38" height="28" />
    <span class="nome">FixMyCampus</span>
  `,
  styles: `
    :host {
      display: flex; /* inline-flex deixava espaço por baixo e subia o logo no cabeçalho */
      align-items: center;
      gap: 10px;
    }

    .logo {
      display: block;
      width: auto;
      height: 28px;
    }

    .nome {
      font-size: var(--fmc-text-base);
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--fmc-text);
    }
  `,
})
export class MarcaComponent {
  private readonly tema = inject(TemaService);

  /** Logo azul no modo claro; logo branco no modo escuro (o azul não se via bem no fundo escuro). */
  protected readonly logo = computed(() =>
    this.tema.escuro() ? 'assets/logo/logo-claro.png' : 'assets/logo/logo-azul.png',
  );
}
