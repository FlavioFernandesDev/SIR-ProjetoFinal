import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, NavController, ToastController } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookmark } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { IdiomaService } from '../core/idioma.service';
import type { Reporte } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';

import { mensagemDeErro } from './erros';

/** Botão para guardar uma avaria (ou retirá-la dos guardados). Sem sessão abre o login. Os técnicos não guardam: só veem o ícone. */
@Component({
  selector: 'app-guardar',
  template: `
    @if (auth.tecnico()) {
      <span class="guardado fixo"><ng-icon name="lucideBookmark" size="20" aria-hidden="true" /></span>
    } @else {
      <ion-button
        fill="clear"
        shape="round"
        [class.guardado]="guardado()"
        [attr.aria-label]="'guardados.guardar' | translate"
        [attr.aria-pressed]="guardado()"
        (click)="alternar()"
      >
        <ng-icon slot="icon-only" name="lucideBookmark" size="20" aria-hidden="true" />
      </ion-button>
    }
  `,
  styles: `
    :host {
      display: block;
    }

    ion-button {
      --color: var(--fmc-text);
      --border-radius: 50%;
      --background-hover: transparent;
      --padding-start: 0;
      --padding-end: 0;
      width: 40px;
      height: 40px;
      min-height: 40px;
      margin: 0;
      /* Sem fundo: o contorno na cor da superfície deixa ver o ícone por cima de qualquer foto. */
      filter: drop-shadow(0 0 0.5px var(--fmc-surface)) drop-shadow(0 0 0.5px var(--fmc-surface))
        drop-shadow(0 0 1px var(--fmc-surface));
    }

    /* Mesmo espaço do botão. */
    .fixo {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
    }

    /* No próprio ícone: dentro de uma toolbar o Ionic troca a cor do botão pela da toolbar. */
    .guardado ng-icon {
      color: var(--fmc-guardado-traco);
    }
  `,
  imports: [IonButton, NgIcon, TranslatePipe],
  viewProviders: [provideIcons({ lucideBookmark })],
})
export class GuardarComponent {
  protected readonly auth = inject(AuthService);
  private readonly idioma = inject(IdiomaService);
  private readonly nav = inject(NavController);
  private readonly reportes = inject(ReportesService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastController);

  readonly reporte = input.required<Reporte>();

  protected readonly guardado = computed(() => this.reportes.estaGuardado(this.reporte()));
  private aEnviar = false;

  protected async alternar(): Promise<void> {
    if (!this.auth.autenticado()) return this.abrirLogin();
    if (this.aEnviar) return;
    this.aEnviar = true;
    try {
      await this.reportes.guardar(this.reporte(), !this.guardado());
    } catch (erro) {
      const message = mensagemDeErro(erro, this.idioma.t);
      const toast = await this.toasts.create({ message, duration: 3000, position: 'top', swipeGesture: 'vertical' });
      await toast.present();
      // Sessão expirada (o interceptor já a terminou).
      if (erro instanceof HttpErrorResponse && erro.status === 401) this.abrirLogin();
    } finally {
      this.aEnviar = false;
    }
  }

  /** Depois de entrar (ou de desistir) volta à página onde se estava. */
  private abrirLogin(): void {
    const url = this.router.url;
    void this.nav.navigateForward('/login', { queryParams: { voltar: url, origem: url } });
  }
}
