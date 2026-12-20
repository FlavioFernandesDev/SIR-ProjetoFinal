import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular';

import { HeaderComponent } from '../shared/header.component';

@Component({
  selector: 'app-reportar',
  templateUrl: 'reportar.page.html',
  styleUrls: ['reportar.page.scss'],
  imports: [IonContent, HeaderComponent],
})
export class ReportarPage {}
