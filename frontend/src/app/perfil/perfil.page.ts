import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonRouterLink,
  IonSkeletonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCalendar,
  lucideClipboardList,
  lucidePencil,
  lucideTriangleAlert,
  lucideUser,
  lucideUsers,
} from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { IdiomaService } from '../core/idioma.service';
import { AvatarComponent } from '../shared/avatar.component';

interface Linha {
  /** Chave do texto em `perfil` (ver src/app/i18n). */
  chave: string;
  icone: string;
  /** null enquanto carrega. */
  valor: string | null;
}

/** Perfil de quem tem sessão iniciada (abre ao tocar na foto do cabeçalho). */
@Component({
  selector: 'app-perfil-page',
  templateUrl: 'perfil.page.html',
  styles: `
    .identidade {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--fmc-space-1);
      margin-bottom: var(--fmc-space-6);
      text-align: center;
    }

    .identidade h1,
    .identidade p {
      max-width: 100%;
      margin: 0;
      overflow-wrap: anywhere;
    }

    app-avatar {
      --tamanho: 96px;
      margin-bottom: var(--fmc-space-3);
    }

    /* Redondo e do tamanho dos botões do cabeçalho das tabs. */
    .editar {
      --padding-start: 0;
      --padding-end: 0;
      --border-radius: 50%;
      width: 40px;
      height: 40px;
    }

    ng-icon[slot='start'] {
      margin-inline-end: var(--fmc-space-3);
      color: var(--fmc-text-muted);
    }

    ion-note {
      align-self: center;
      padding: 0;
      font-size: var(--fmc-text-sm);
    }

    ion-skeleton-text {
      width: 48px;
    }
  `,
  imports: [
    RouterLink,
    IonRouterLink,
    AvatarComponent,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSkeletonText,
    IonTitle,
    IonToolbar,
    NgIcon,
    TranslatePipe,
  ],
  viewProviders: [
    provideIcons({
      lucideCalendar,
      lucideClipboardList,
      lucidePencil,
      lucideTriangleAlert,
      lucideUser,
      lucideUsers,
    }),
  ],
})
export class PerfilPage {
  private readonly idioma = inject(IdiomaService);
  protected readonly auth = inject(AuthService);
  protected readonly dados = this.auth.dadosPerfil();

  protected readonly aCarregar = criarLinhas(null, null, null);
  protected readonly linhas = computed(() => {
    if (!this.dados.hasValue()) return null;
    const { utilizador, estatisticas } = this.dados.value();
    const data = new Intl.DateTimeFormat(this.idioma.locale(), { dateStyle: 'long' });
    return criarLinhas(
      String(estatisticas.reportadas),
      String(estatisticas.votadas),
      data.format(new Date(utilizador.createdAt)),
    );
  });
}

function criarLinhas(reportadas: string | null, votadas: string | null, criada: string | null): Linha[] {
  return [
    { chave: 'reportadas', icone: 'lucideClipboardList', valor: reportadas },
    { chave: 'votadas', icone: 'lucideUsers', valor: votadas },
    { chave: 'contaCriada', icone: 'lucideCalendar', valor: criada },
  ];
}
