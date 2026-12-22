import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonAvatar, IonButton, IonIcon, NavController } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { personAddOutline } from 'ionicons/icons';

import { AuthService } from '../core/auth.service';

/**
 * Canto superior direito do app-header: sem sessão é o botão para entrar;
 * com sessão é a foto de perfil (por agora uma imagem provisória), que abre o perfil.
 */
@Component({
  selector: 'app-perfil',
  templateUrl: 'perfil.component.html',
  styles: `
    /* 40x40 nos dois casos, para o cabeçalho não mexer ao entrar ou sair. */
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
    }

    ion-button {
      --padding-start: 0;
      --padding-end: 0;
      --border-radius: 50%;
      --color: var(--fmc-text);
      width: 40px;
      height: 40px;
      margin: 0;
    }

    /* Tamanho e traço parecidos com os do sino ao lado. */
    ion-icon {
      --ionicon-stroke-width: 40px;
      font-size: 24px;
    }

    ion-avatar {
      width: 32px;
      height: 32px;
    }
  `,
  imports: [IonAvatar, IonButton, IonIcon, TranslatePipe],
})
export class PerfilComponent {
  protected readonly auth = inject(AuthService);
  private readonly nav = inject(NavController);
  private readonly router = inject(Router);

  constructor() {
    addIcons({ personAddOutline });
  }

  protected abrirPerfil(): void {
    void this.nav.navigateForward('/perfil');
  }

  /** Abre o login e, depois de entrar, volta à página atual. */
  protected entrar(): void {
    const url = this.router.url;
    void this.nav.navigateForward('/login', { queryParams: { voltar: url, origem: url } });
  }
}
