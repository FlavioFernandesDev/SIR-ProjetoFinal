import { Component, computed, inject } from '@angular/core';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookmark, lucideTriangleAlert } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { ReporteCardComponent } from '../avarias/reporte-card.component';
import { ReporteEsqueletoComponent } from '../avarias/reporte-esqueleto.component';
import { AuthService } from '../core/auth.service';
import { ReportesService } from '../core/reportes.service';

/** Definições > Guardados: as avarias que quem tem sessão iniciada guardou. */
@Component({
  selector: 'app-guardados',
  templateUrl: 'guardados.page.html',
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
  viewProviders: [provideIcons({ lucideBookmark, lucideTriangleAlert })],
})
export class GuardadosPage {
  private readonly servico = inject(ReportesService);
  protected readonly auth = inject(AuthService);
  protected readonly lista = this.servico.guardados();
  /** Ao retirar um dos guardados o cartão sai logo da lista. */
  protected readonly reportes = computed(() =>
    this.lista.hasValue() ? this.lista.value().reportes.filter((r) => this.servico.estaGuardado(r)) : [],
  );
  /** Cartões a cinzento na primeira carga. */
  protected readonly esqueletos = [1, 2, 3];
}
