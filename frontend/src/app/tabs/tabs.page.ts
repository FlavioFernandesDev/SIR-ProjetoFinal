import { Component, EnvironmentInjector, inject } from '@angular/core';
import { IonBadge, IonTabs, IonTabBar, IonTabButton, IonLabel } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCirclePlus, lucideClipboardCheck, lucideSettings, lucideWrench } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { ReportesService } from '../core/reportes.service';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonBadge, IonTabs, IonTabBar, IonTabButton, IonLabel, NgIcon, TranslatePipe],
  viewProviders: [provideIcons({ lucideWrench, lucideCirclePlus, lucideClipboardCheck, lucideSettings })],
})
export class TabsPage {
  protected readonly auth = inject(AuthService);
  protected readonly reportes = inject(ReportesService);
  public environmentInjector = inject(EnvironmentInjector);
}
