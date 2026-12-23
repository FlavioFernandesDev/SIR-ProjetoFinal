import { Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowUp, lucideBookmark } from '@ng-icons/lucide';

import { AuthService } from '../core/auth.service';
import { IdiomaService } from '../core/idioma.service';
import type { Reporte } from '../core/modelos';

/** Etiquetas pequenas por cima da foto: quantas pessoas a avaria afeta e, só para os técnicos, quantas a guardaram. */
@Component({
  selector: 'app-contadores',
  template: `
    <span class="fmc-tag afetados" [title]="textoAfetados()">
      <ng-icon name="lucideArrowUp" size="14" aria-hidden="true" />
      <span aria-hidden="true">{{ reporte().totalVotos }}</span>
      <span class="fmc-sr-only">{{ textoAfetados() }}</span>
    </span>
    @if (auth.tecnico()) {
      <span class="fmc-tag guardados" [title]="textoGuardados()">
        <ng-icon name="lucideBookmark" size="14" aria-hidden="true" />
        <span aria-hidden="true">{{ totalGuardados() }}</span>
        <span class="fmc-sr-only">{{ textoGuardados() }}</span>
      </span>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: var(--fmc-space-2);
    }

    /* Mesmas medidas do badge do estado, que está ao lado: com borda pareciam mais pequenas. */
    .fmc-tag {
      padding: 0 10px;
      border: 0;
      border-radius: var(--fmc-radius-full);
    }

    .afetados ng-icon {
      color: var(--fmc-resolvido-dot);
    }

    .guardados ng-icon {
      color: var(--fmc-guardado-traco);
    }
  `,
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideArrowUp, lucideBookmark })],
})
export class ContadoresComponent {
  protected readonly auth = inject(AuthService);
  private readonly idioma = inject(IdiomaService);
  readonly reporte = input.required<Reporte>();

  protected readonly totalGuardados = computed(() => this.reporte().totalGuardados ?? 0);

  /** Textos completos para leitores de ecrã e ao passar o rato. */
  protected readonly textoAfetados = computed(() => {
    const afetados = this.idioma.plural('afetados', this.reporte().totalVotos);
    return this.reporte().jaVotei ? `${afetados}. ${this.idioma.t('cartao.tambemTeAfeta')}` : afetados;
  });
  protected readonly textoGuardados = computed(() => this.idioma.plural('vezesGuardada', this.totalGuardados()));
}
