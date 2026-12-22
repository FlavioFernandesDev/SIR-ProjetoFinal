import { Component } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookmark } from '@ng-icons/lucide';

/** Definições > Guardados. Por agora só o estado vazio: a API ainda não permite guardar avarias. */
@Component({
  selector: 'app-guardados',
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/definicoes" text="" aria-label="Voltar" />
        </ion-buttons>
        <ion-title>Guardados</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="fmc-page">
        <div class="fmc-empty">
          <ng-icon name="lucideBookmark" size="32" aria-hidden="true" />
          <h3>Sem avarias guardadas</h3>
          <p>Em breve vais poder guardar avarias e encontrá-las aqui.</p>
        </div>
      </div>
    </ion-content>
  `,
  imports: [IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar, NgIcon],
  viewProviders: [provideIcons({ lucideBookmark })],
})
export class GuardadosPage {}
