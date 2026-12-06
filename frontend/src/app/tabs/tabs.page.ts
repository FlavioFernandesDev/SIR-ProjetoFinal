import { Component, EnvironmentInjector, inject } from '@angular/core';
import { IonTabs, IonTabBar, IonTabButton, IonLabel } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookmark, lucideCirclePlus, lucideWrench } from '@ng-icons/lucide';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonTabs, IonTabBar, IonTabButton, IonLabel, NgIcon],
  viewProviders: [provideIcons({ lucideWrench, lucideCirclePlus, lucideBookmark })],
})
export class TabsPage {
  public environmentInjector = inject(EnvironmentInjector);
}
