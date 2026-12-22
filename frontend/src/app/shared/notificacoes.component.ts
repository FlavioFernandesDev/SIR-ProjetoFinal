import { Component, computed, inject, signal } from '@angular/core';
import {
  IonBadge,
  IonButton,
  IonContent,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonPopover,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell, lucideBellOff } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { IdiomaService } from '../core/idioma.service';
import { NotificacoesService } from '../core/notificacoes.service';

import { haQuantoTempo } from './formatos';

/**
 * Botão das notificações (sino com contador) e o painel que abre.
 * Está no canto superior direito do app-header.
 */
@Component({
  selector: 'app-notificacoes',
  templateUrl: 'notificacoes.component.html',
  styleUrls: ['notificacoes.component.scss'],
  imports: [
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
    TranslatePipe,
  ],
  viewProviders: [provideIcons({ lucideBell, lucideBellOff })],
})
export class NotificacoesComponent {
  protected readonly notificacoes = inject(NotificacoesService);
  protected readonly idioma = inject(IdiomaService);

  protected readonly aberto = signal(false);
  /** O clique que abriu o painel: o popover aparece junto ao botão. */
  protected evento: Event | undefined;

  protected readonly contador = computed(() => {
    const n = this.notificacoes.naoLidas();
    return n > 9 ? '9+' : String(n);
  });

  protected readonly rotulo = computed(() => {
    const n = this.notificacoes.naoLidas();
    return n === 0 ? this.idioma.t('notificacoes.titulo') : this.idioma.t('notificacoes.porLer', { n });
  });

  protected readonly haQuantoTempo = haQuantoTempo;

  protected abrir(evento: Event): void {
    this.evento = evento;
    this.aberto.set(true);
  }
}
