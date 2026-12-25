import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { BarraComponent } from './barra/barra.component';
import { EcraService } from './core/ecra.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet, BarraComponent],
})
export class AppComponent {
  protected readonly ecra = inject(EcraService);
}
