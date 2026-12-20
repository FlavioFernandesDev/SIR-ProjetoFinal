import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular';

import { CabecalhoComponent } from '../shared/cabecalho.component';

@Component({
  selector: 'app-reportar',
  templateUrl: 'reportar.page.html',
  styleUrls: ['reportar.page.scss'],
  imports: [IonContent, CabecalhoComponent],
})
export class ReportarPage {}
