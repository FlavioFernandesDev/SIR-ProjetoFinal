import { Component, inject } from '@angular/core';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClipboardList, lucideTriangleAlert } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { ReporteCardComponent } from '../avarias/reporte-card.component';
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
  `,
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonSpinner,
    IonTitle,
    IonToolbar,
    NgIcon,
    TranslatePipe,
    ReporteCardComponent,
  ],
  viewProviders: [provideIcons({ lucideClipboardList, lucideTriangleAlert })],
})
export class MeusReportesPage {
  protected readonly auth = inject(AuthService);
  protected readonly lista = inject(ReportesService).meus();
}
