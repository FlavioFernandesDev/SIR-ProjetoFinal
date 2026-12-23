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
  NavController,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell, lucideBellOff } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { EcraService } from '../core/ecra.service';
import { IdiomaService } from '../core/idioma.service';
import { NotificacoesService, type Notificacao } from '../core/notificacoes.service';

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

  private readonly ecra = inject(EcraService);
  private readonly nav = inject(NavController);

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

  /** No desktop o sino não está sempre no mesmo sítio: o painel alinha-se com ele ao abrir. */
  protected readonly margem = signal<number | null>(null);

  /** Marca como lida e abre a página da avaria, se a puder ver. O painel fecha-se antes: ao sair da página o Ionic congela-a e ele ficava aberto. */
  protected async verAvaria(notificacao: Notificacao, painel: IonPopover): Promise<void> {
    this.notificacoes.marcarLida(notificacao.id);
    if (!this.notificacoes.podeAbrir(notificacao)) return;
    await painel.dismiss();
    void this.nav.navigateForward(['/avarias', notificacao.reporte]);
  }

  protected abrir(evento: Event): void {
    const sino = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    this.margem.set(this.ecra.desktop() ? window.innerWidth - sino.right : null);
    this.evento = evento;
    this.aberto.set(true);
  }
}
