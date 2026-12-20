import { Component, computed, inject, signal } from '@angular/core';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonPopover,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell, lucideBellOff } from '@ng-icons/lucide';

import { NotificacoesService } from '../core/notificacoes.service';

import { haQuantoTempo } from './formatos';
import { MarcaComponent } from './marca.component';

/**
 * Cabeçalho comum dos ecrãs das tabs: logo à esquerda e notificações à direita.
 * Uso: pôr `<app-header />` antes do `<ion-content>` da página.
 */
@Component({
  selector: 'app-header',
  templateUrl: 'header.component.html',
  styleUrls: ['header.component.scss'],
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonBadge,
    IonPopover,
    IonContent,
    IonList,
    IonListHeader,
    IonItem,
    IonLabel,
    IonNote,
    NgIcon,
    MarcaComponent,
  ],
  viewProviders: [provideIcons({ lucideBell, lucideBellOff })],
})
export class HeaderComponent {
  protected readonly notificacoes = inject(NotificacoesService);

  protected readonly aberto = signal(false);
  /** O clique que abriu o painel: o popover aparece junto ao botão. */
  protected evento: Event | undefined;

  protected readonly contador = computed(() => {
    const n = this.notificacoes.naoLidas();
    return n > 9 ? '9+' : String(n);
  });

  protected readonly rotulo = computed(() => {
    const n = this.notificacoes.naoLidas();
    if (n === 0) return 'Notificações';
    return n === 1 ? 'Notificações, 1 por ler' : `Notificações, ${n} por ler`;
  });

  protected readonly haQuantoTempo = haQuantoTempo;

  protected abrir(evento: Event): void {
    this.evento = evento;
    this.aberto.set(true);
  }
}
