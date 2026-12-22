import { Component, inject } from '@angular/core';
import { IonContent, IonLabel, IonSegment, IonSegmentButton } from '@ionic/angular';

import { TemaService } from '../core/tema.service';
import { HeaderComponent } from '../shared/header.component';

/** Página Definições: escolha do tema da app. */
@Component({
  selector: 'app-definicoes',
  templateUrl: 'definicoes.page.html',
  styles: `
    h2 {
      font-size: var(--fmc-text-base);
    }
  `,
  imports: [IonContent, IonLabel, IonSegment, IonSegmentButton, HeaderComponent],
})
export class DefinicoesPage {
  private readonly temaService = inject(TemaService);

  protected readonly tema = this.temaService.tema;

  protected mudarTema(valor: unknown): void {
    this.temaService.definir(valor === 'claro' || valor === 'escuro' ? valor : 'sistema');
  }
}
