import { Component, inject } from '@angular/core';
import { IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { EcraService } from '../core/ecra.service';

import { MarcaComponent } from './marca.component';
import { NotificacoesComponent } from './notificacoes.component';
import { PerfilComponent } from './perfil.component';

/**
 * Cabeçalho comum dos ecrãs das tabs: logo à esquerda e notificações e perfil à direita.
 * Uso: pôr `<app-header />` antes do `<ion-content>` da página.
 */
@Component({
  selector: 'app-header',
  templateUrl: 'header.component.html',
  styleUrls: ['header.component.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, MarcaComponent, NotificacoesComponent, PerfilComponent],
})
export class HeaderComponent {
  protected readonly ecra = inject(EcraService);
}
