import { Component, EnvironmentInjector, inject, signal } from '@angular/core';
import { IonBadge, IonTabs, IonTabBar, IonTabButton, IonLabel } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCirclePlus, lucideClipboardCheck, lucideSettings, lucideWrench } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { ReportesService } from '../core/reportes.service';
import { IndicadorDirective } from '../shared/indicador.directive';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonBadge, IonTabs, IonTabBar, IonTabButton, IonLabel, NgIcon, TranslatePipe, IndicadorDirective],
  viewProviders: [provideIcons({ lucideWrench, lucideCirclePlus, lucideClipboardCheck, lucideSettings })],
})
export class TabsPage {
  protected readonly auth = inject(AuthService);
  protected readonly reportes = inject(ReportesService);
  /** Tab escolhida, para o indicador saber para onde deslizar. */
  protected readonly tab = signal('avarias');
  public environmentInjector = inject(EnvironmentInjector);
}
