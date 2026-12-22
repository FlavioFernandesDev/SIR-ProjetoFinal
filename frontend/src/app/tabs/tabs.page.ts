import { Component, EnvironmentInjector, inject } from '@angular/core';
import { IonTabs, IonTabBar, IonTabButton, IonLabel } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCirclePlus, lucideSettings, lucideWrench } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonTabs, IonTabBar, IonTabButton, IonLabel, NgIcon, TranslatePipe],
  viewProviders: [provideIcons({ lucideWrench, lucideCirclePlus, lucideSettings })],
})
export class TabsPage {
  public environmentInjector = inject(EnvironmentInjector);
}
