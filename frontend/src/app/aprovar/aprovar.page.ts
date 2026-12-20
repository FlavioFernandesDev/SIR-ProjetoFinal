import { Component, effect, inject } from '@angular/core';
import { IonButton, IonContent, IonRefresher, IonRefresherContent } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClipboardCheck, lucideTriangleAlert } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { ReporteCardComponent } from '../avarias/reporte-card.component';
import { ReporteEsqueletoComponent } from '../avarias/reporte-esqueleto.component';
import { ReportesService } from '../core/reportes.service';
import { FlagsComponent } from '../shared/flags.component';
import { HeaderComponent } from '../shared/header.component';
import { MudarEstadoComponent } from '../shared/mudar-estado.component';

/** Só técnicos: os reportes que a IA não aprovou, com o motivo. Só ficam públicos se forem aprovados aqui. */
@Component({
  selector: 'app-aprovar',
  templateUrl: 'aprovar.page.html',
  styles: `
    .grelha {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
      gap: var(--fmc-space-4);
    }

    .fmc-empty {
      grid-column: 1 / -1;
    }

    h2 {
      font-size: var(--fmc-text-base);
    }
  `,
  imports: [
    IonButton,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    NgIcon,
    TranslatePipe,
    ReporteCardComponent,
    ReporteEsqueletoComponent,
    FlagsComponent,
    HeaderComponent,
    MudarEstadoComponent,
  ],
  viewProviders: [provideIcons({ lucideClipboardCheck, lucideTriangleAlert })],
})
export class AprovarPage {
  protected readonly lista = inject(ReportesService).porAprovar;
  protected readonly esqueletos = [1, 2, 3];
  private refresher: HTMLIonRefresherElement | null = null;

  constructor() {
    // O "puxar para atualizar" fecha-se quando o pedido acaba.
    effect(() => {
      if (!this.lista.isLoading() && this.refresher) {
        void this.refresher.complete();
        this.refresher = null;
      }
    });
  }

  /** Ao abrir a tab vê-se logo o que chegou entretanto. */
  ionViewWillEnter(): void {
    this.lista.reload();
  }

  protected atualizar(evento: CustomEvent): void {
    this.refresher = evento.target as HTMLIonRefresherElement;
    this.lista.reload();
  }
}
