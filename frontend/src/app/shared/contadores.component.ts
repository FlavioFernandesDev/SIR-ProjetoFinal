import { Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowUp, lucideBookmark } from '@ng-icons/lucide';

import { IdiomaService } from '../core/idioma.service';
import type { Reporte } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';

/** Etiquetas pequenas por cima da foto: quantas pessoas a avaria afeta e quantas a guardaram. */
@Component({
  selector: 'app-contadores',
  template: `
    <span class="fmc-tag afetados" [title]="textoAfetados()">
      <ng-icon name="lucideArrowUp" size="14" aria-hidden="true" />
      <span aria-hidden="true">{{ reporte().totalVotos }}</span>
      <span class="fmc-sr-only">{{ textoAfetados() }}</span>
    </span>
    <span class="fmc-tag guardados" [class.guardado]="guardado()" [title]="textoGuardados()">
      <ng-icon name="lucideBookmark" size="14" aria-hidden="true" />
      <span aria-hidden="true">{{ totalGuardados() }}</span>
      <span class="fmc-sr-only">{{ textoGuardados() }}</span>
    </span>
  `,
  styles: `
    :host {
      display: flex;
      gap: var(--fmc-space-2);
    }

    .fmc-tag {
      border-radius: var(--fmc-radius-full);
      font-weight: 600;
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
  private readonly idioma = inject(IdiomaService);
  private readonly reportes = inject(ReportesService);
  readonly reporte = input.required<Reporte>();

  protected readonly guardado = computed(() => this.reportes.estaGuardado(this.reporte()));
  protected readonly totalGuardados = computed(() => this.reportes.totalGuardados(this.reporte()));

  /** Textos completos para leitores de ecrã e ao passar o rato. */
  protected readonly textoAfetados = computed(() => {
    const afetados = this.idioma.plural('afetados', this.reporte().totalVotos);
    return this.reporte().jaVotei ? `${afetados}. ${this.idioma.t('cartao.tambemTeAfeta')}` : afetados;
  });
  protected readonly textoGuardados = computed(() => this.idioma.plural('vezesGuardada', this.totalGuardados()));
}
