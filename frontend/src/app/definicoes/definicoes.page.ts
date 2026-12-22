import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonItem, IonLabel, IonList, IonRouterLink, IonSelect, IonSelectOption } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookmark, lucideClipboardList, lucidePalette } from '@ng-icons/lucide';

import { TemaService } from '../core/tema.service';
import { HeaderComponent } from '../shared/header.component';

/** Página Definições: uma linha por definição (o tema muda-se aqui; as outras abrem uma página). */
@Component({
  selector: 'app-definicoes',
  templateUrl: 'definicoes.page.html',
  styles: `
    ng-icon[slot='start'] {
      margin-inline-end: var(--fmc-space-3);
      color: var(--fmc-text-muted);
    }

    /* Sem fundo próprio, que tapava a onda ao tocar na linha (via-se uma caixa escura), e com o tamanho de letra das outras linhas. */
    ion-select {
      --background: transparent;
      font-size: var(--fmc-text-sm);
    }
  `,
  imports: [
    RouterLink,
    IonContent,
    IonItem,
    IonLabel,
    IonList,
    IonRouterLink,
    IonSelect,
    IonSelectOption,
    NgIcon,
    HeaderComponent,
  ],
  viewProviders: [provideIcons({ lucideBookmark, lucideClipboardList, lucidePalette })],
})
export class DefinicoesPage {
  private readonly temaService = inject(TemaService);

  protected readonly tema = this.temaService.tema;

  protected mudarTema(valor: unknown): void {
    this.temaService.definir(valor === 'claro' || valor === 'escuro' ? valor : 'sistema');
  }
}
