import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular';

import { HeaderComponent } from '../shared/header.component';

@Component({
  selector: 'app-guardado',
  templateUrl: 'guardado.page.html',
  styleUrls: ['guardado.page.scss'],
  imports: [IonContent, HeaderComponent],
})
export class GuardadoPage {}
