import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonAvatar, IonButton, NavController } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLogIn, lucideUser } from '@ng-icons/lucide';

import { AuthService } from '../core/auth.service';

/**
 * Canto superior direito do app-header: sem sessão é o botão para entrar;
 * com sessão é a foto de perfil (por agora um boneco).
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

    ion-avatar {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border: 1px solid var(--fmc-border);
      background: var(--fmc-muted);
      color: var(--fmc-text-muted);
    }
  `,
  imports: [IonAvatar, IonButton, NgIcon],
  viewProviders: [provideIcons({ lucideLogIn, lucideUser })],
})
export class PerfilComponent {
  protected readonly auth = inject(AuthService);
  private readonly nav = inject(NavController);
  private readonly router = inject(Router);

  /** Abre o login e, depois de entrar, volta à página atual. Sem animação, como no auth.guard.ts. */
  protected entrar(): void {
    void this.nav.navigateRoot('/login', { animated: false, queryParams: { voltar: this.router.url } });
  }
}
