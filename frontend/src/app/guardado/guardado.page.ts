import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular';

import { CabecalhoComponent } from '../shared/cabecalho.component';

@Component({
  selector: 'app-guardado',
  templateUrl: 'guardado.page.html',
  styleUrls: ['guardado.page.scss'],
  imports: [IonContent, CabecalhoComponent],
})
export class GuardadoPage {}
