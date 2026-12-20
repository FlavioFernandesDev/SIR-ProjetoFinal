import { Component } from '@angular/core';
import { IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { MarcaComponent } from './marca.component';
import { NotificacoesComponent } from './notificacoes.component';

/**
 * Cabeçalho comum dos ecrãs das tabs: logo à esquerda e notificações à direita.
 * Uso: pôr `<app-header />` antes do `<ion-content>` da página.
 */
@Component({
  selector: 'app-header',
  templateUrl: 'header.component.html',
  styleUrls: ['header.component.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, MarcaComponent, NotificacoesComponent],
})
export class HeaderComponent {}
