import { Component, inject } from '@angular/core';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClipboardList, lucideTriangleAlert } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { ReporteCardComponent } from '../avarias/reporte-card.component';
import { ReporteEsqueletoComponent } from '../avarias/reporte-esqueleto.component';
import { AuthService } from '../core/auth.service';
import { ReportesService } from '../core/reportes.service';

/** Definições > Meus reportes: as avarias criadas por quem tem sessão iniciada. */
@Component({
  selector: 'app-meus-reportes',
  templateUrl: 'meus-reportes.page.html',
  styles: `
    .grelha {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
      gap: var(--fmc-space-4);
    }

    /* No desktop os cartões ficam do tamanho dos da página Avarias, mesmo que haja só um. */
    @media (min-width: 992px) {
      .grelha {
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      }

      .grelha .fmc-empty {
        grid-column: 1 / -1;
      }
    }
  `,
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    NgIcon,
    TranslatePipe,
    ReporteCardComponent,
    ReporteEsqueletoComponent,
  ],
  viewProviders: [provideIcons({ lucideClipboardList, lucideTriangleAlert })],
})
export class MeusReportesPage {
  protected readonly auth = inject(AuthService);
  protected readonly lista = inject(ReportesService).meus();
  /** Cartões a cinzento na primeira carga. */
  protected readonly esqueletos = [1, 2, 3];
}
