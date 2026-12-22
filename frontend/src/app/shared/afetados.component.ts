import { Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideUsers } from '@ng-icons/lucide';

import { IdiomaService } from '../core/idioma.service';
import type { Reporte } from '../core/modelos';

/** Etiqueta pequena, por cima da foto, com o número de pessoas afetadas (a azul se também afeta quem está a ver). */
@Component({
  selector: 'app-afetados',
  template: `
    <span class="fmc-tag" [class.ja-votei]="reporte().jaVotei" [title]="texto()">
      <ng-icon name="lucideUsers" size="14" aria-hidden="true" />
      <span aria-hidden="true">{{ reporte().totalVotos }}</span>
      <span class="fmc-sr-only">{{ texto() }}</span>
    </span>
  `,
  styles: `
    :host {
      display: block;
    }

    .fmc-tag {
      border-radius: var(--fmc-radius-full);
      font-weight: 600;
    }

    .ja-votei {
      color: var(--fmc-analise-fg);
    }
  `,
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideUsers })],
})
export class AfetadosComponent {
  private readonly idioma = inject(IdiomaService);
  readonly reporte = input.required<Reporte>();

  /** Texto completo para leitores de ecrã e ao passar o rato. */
  protected readonly texto = computed(() => {
    const afetados = this.idioma.plural('afetados', this.reporte().totalVotos);
    return this.reporte().jaVotei ? `${afetados}. ${this.idioma.t('cartao.tambemTeAfeta')}` : afetados;
  });
}
