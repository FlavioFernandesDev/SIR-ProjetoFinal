import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonContent,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonRouterLink,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBookmark,
  lucideBuilding2,
  lucideClipboardList,
  lucideDoorOpen,
  lucideKeyRound,
  lucideLanguages,
  lucideLayers,
  lucideLogOut,
  lucidePalette,
  lucideTags,
} from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { IDIOMAS, IdiomaService, type Idioma } from '../core/idioma.service';
import type { TipoOpcao } from '../core/modelos';
import { TemaService } from '../core/tema.service';
import { HeaderComponent } from '../shared/header.component';

/** Página Definições: uma linha por definição (o tema e o idioma mudam-se aqui; as outras abrem uma página). */
@Component({
  selector: 'app-definicoes',
  templateUrl: 'definicoes.page.html',
  styles: `
    ng-icon[slot='start'] {
      margin-inline-end: var(--fmc-space-3);
      color: var(--fmc-text-muted);
    }

    /* Espaço entre a secção Interface e a Conta. */
    ion-list + ion-list-header {
      margin-top: var(--fmc-space-6);
    }

    /* Separado das definições e a vermelho, para não se tocar sem querer. */
    ion-list.sessao.list-inset.md {
      margin-top: var(--fmc-space-6);
    }

    .sessao ion-item {
      --color: var(--ion-color-danger);
    }

    .sessao ng-icon[slot='start'] {
      color: inherit;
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
    IonListHeader,
    IonRouterLink,
    IonSelect,
    IonSelectOption,
    NgIcon,
    TranslatePipe,
    HeaderComponent,
  ],
  viewProviders: [
    provideIcons({
      lucideBookmark,
      lucideBuilding2,
      lucideClipboardList,
      lucideDoorOpen,
      lucideKeyRound,
      lucideLanguages,
      lucideLayers,
      lucideLogOut,
      lucidePalette,
      lucideTags,
    }),
  ],
})
export class DefinicoesPage {
  private readonly temaService = inject(TemaService);

  protected readonly auth = inject(AuthService);
  private readonly idiomaService = inject(IdiomaService);

  protected readonly tema = this.temaService.tema;
  protected readonly idioma = this.idiomaService.idioma;
  protected readonly idiomas = IDIOMAS;
  /** Só para técnicos: as opções do formulário "Reportar". */
  protected readonly opcoesCampus: readonly { tipo: TipoOpcao; icone: string }[] = [
    { tipo: 'categorias', icone: 'lucideTags' },
    { tipo: 'blocos', icone: 'lucideBuilding2' },
    { tipo: 'pisos', icone: 'lucideLayers' },
    { tipo: 'salas', icone: 'lucideDoorOpen' },
  ];

  protected mudarTema(valor: unknown): void {
    this.temaService.definir(valor === 'claro' || valor === 'escuro' ? valor : 'sistema');
  }

  protected mudarIdioma(idioma: Idioma): void {
    this.idiomaService.definir(idioma);
  }
}
