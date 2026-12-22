import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal, viewChild, type ElementRef } from '@angular/core';
import {
  AlertController,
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
  IonSpinner,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCalendar,
  lucideCamera,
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
import { mensagemDeErro } from '../shared/erros';
import { erroTamanhoFoto, erroTipoFoto, reduzirFoto } from '../shared/foto';

interface Linha {
  /** Chave do texto em `perfil` (ver src/app/i18n). */
  chave: string;
  icone: string;
  /** null enquanto carrega. */
  valor: string | null;
}

/** Perfil de quem tem sessão iniciada (abre ao tocar na foto do cabeçalho). O nome e a foto mudam-se aqui, depois de confirmar a palavra-passe. */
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

    .foto {
      position: relative;
      width: 96px;
      height: 96px;
      margin-bottom: var(--fmc-space-3);
    }

    .foto ion-button {
      --padding-start: 0;
      --padding-end: 0;
      --border-radius: 50%;
      margin: 0;
      width: 96px;
      height: 96px;
    }

    app-avatar {
      --tamanho: 96px;
    }

    /* Só um sinal de que a foto se pode mudar: o toque é na foto toda. */
    .camara {
      position: absolute;
      right: -2px;
      bottom: -2px;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border: 1px solid var(--fmc-border);
      border-radius: 50%;
      background: var(--fmc-surface);
      pointer-events: none;
    }

    .camara ion-spinner {
      width: 16px;
      height: 16px;
    }

    /* O nome é um botão, com o aspeto do título. */
    .nome {
      --padding-start: var(--fmc-space-2);
      --padding-end: var(--fmc-space-2);
      --color: var(--fmc-text);
      max-width: 100%;
      margin: 0;
      font-size: inherit;
      font-weight: inherit;
      letter-spacing: inherit;
    }

    /* O espaço do lápis faz parte da última palavra e o ícone fica por cima dele: assim nunca passa sozinho
       para a linha de baixo quando o nome ocupa várias linhas. */
    .nome .texto {
      padding-inline-end: 22px;
    }

    .nome ng-icon {
      display: inline-flex;
      margin-inline-start: -16px;
      color: var(--fmc-text-muted);
      vertical-align: middle;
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
    IonSpinner,
    IonTitle,
    IonToolbar,
    NgIcon,
    TranslatePipe,
  ],
  viewProviders: [
    provideIcons({
      lucideCalendar,
      lucideCamera,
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
  private readonly alertas = inject(AlertController);
  private readonly toasts = inject(ToastController);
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

  private readonly ficheiro = viewChild<ElementRef<HTMLInputElement>>('ficheiro');
  protected readonly aEnviarFoto = signal(false);
  /** Palavra-passe já confirmada, só enquanto se escolhe a foto. */
  private passwordFoto = '';

  protected async mudarNome(): Promise<void> {
    const passwordAtual = await this.pedirPassword();
    if (!passwordAtual) return;

    const { t } = this.idioma;
    let mudou = false;
    const alerta = await this.alertas.create({
      header: t('perfil.mudarNome'),
      inputs: [
        {
          name: 'nome',
          type: 'text',
          value: this.auth.utilizador()?.nome,
          placeholder: t('login.nome'),
          attributes: { maxlength: 80, autocomplete: 'name' },
        },
      ],
      buttons: [
        { text: t('comum.cancelar'), role: 'cancel' },
        {
          text: t('comum.guardar'),
          handler: async (valores: { nome: string }) => {
            const nome = valores.nome.trim();
            if (nome.length < 2) {
              alerta.message = t('login.nomeErro');
              return false;
            }
            if (nome === this.auth.utilizador()?.nome) return true;
            return this.tentar(alerta, async () => {
              await this.auth.atualizar({ nome, passwordAtual });
              mudou = true;
            });
          },
        },
      ],
    });
    await alerta.present();
    alerta.querySelector('input')?.focus();
    // Só depois de o alerta fechar, para o aviso se ver bem.
    await alerta.onDidDismiss();
    if (mudou) await this.mostrarToast(t('perfil.nomeAlterado'));
  }

  protected async mudarFoto(): Promise<void> {
    const password = await this.pedirPassword();
    if (!password) return;
    this.passwordFoto = password;

    // O browser só abre a escolha de ficheiros pouco depois de um toque. Se a API demorou a responder, pede-se outro.
    if (navigator.userActivation?.isActive !== false) {
      this.ficheiro()?.nativeElement.click();
      return;
    }
    const { t } = this.idioma;
    const alerta = await this.alertas.create({
      header: t('perfil.confirmada'),
      buttons: [
        { text: t('comum.cancelar'), role: 'cancel' },
        { text: t('perfil.escolherFoto'), handler: () => this.ficheiro()?.nativeElement.click() },
      ],
    });
    await alerta.present();
  }

  protected async fotoEscolhida(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const ficheiro = input.files?.[0];
    input.value = ''; // permite escolher a mesma foto outra vez
    const passwordAtual = this.passwordFoto;
    this.passwordFoto = '';
    if (!ficheiro) return;

    const { t } = this.idioma;
    this.aEnviarFoto.set(true);
    try {
      const erroTipo = erroTipoFoto(ficheiro);
      const foto = erroTipo ? ficheiro : await reduzirFoto(ficheiro);
      const erro = erroTipo ?? erroTamanhoFoto(foto);
      if (erro) {
        await this.mostrarToast(t(erro));
        return;
      }
      await this.auth.atualizar({ passwordAtual, foto });
      await this.mostrarToast(t('perfil.fotoAlterada'));
    } catch (erro) {
      await this.mostrarToast(mensagemDeErro(erro, t));
    } finally {
      this.aEnviarFoto.set(false);
    }
  }

  /** Pede a palavra-passe e confirma-a na API. Devolve null se a pessoa desistir. */
  private async pedirPassword(): Promise<string | null> {
    const { t } = this.idioma;
    let confirmada: string | null = null;
    const alerta = await this.alertas.create({
      header: t('perfil.confirmar'),
      message: t('perfil.confirmarTexto'),
      inputs: [
        {
          name: 'password',
          type: 'password',
          placeholder: t('login.password'),
          attributes: { autocomplete: 'current-password' },
        },
      ],
      buttons: [
        { text: t('comum.cancelar'), role: 'cancel' },
        {
          text: t('comum.continuar'),
          handler: async ({ password }: { password: string }) => {
            if (!password) {
              alerta.message = t('login.passwordErro');
              return false;
            }
            return this.tentar(alerta, async () => {
              await this.auth.confirmarPassword(password);
              confirmada = password;
            });
          },
        },
      ],
    });
    await alerta.present();
    alerta.querySelector('input')?.focus();
    await alerta.onDidDismiss();
    return confirmada;
  }

  /** Para os botões dos alertas: se a ação falhar mostra o erro e o alerta fica aberto (devolve false). */
  private async tentar(alerta: HTMLIonAlertElement, acao: () => Promise<void>): Promise<boolean> {
    try {
      await acao();
      return true;
    } catch (erro) {
      // Sessão expirada: o alerta fecha e a página diz que a sessão terminou.
      if (erro instanceof HttpErrorResponse && erro.status === 401) return true;
      alerta.message = mensagemDeErro(erro, this.idioma.t);
      return false;
    }
  }

  private async mostrarToast(message: string): Promise<void> {
    const toast = await this.toasts.create({ message, duration: 2500, position: 'top', swipeGesture: 'vertical' });
    await toast.present();
  }
}

function criarLinhas(reportadas: string | null, votadas: string | null, criada: string | null): Linha[] {
  return [
    { chave: 'reportadas', icone: 'lucideClipboardList', valor: reportadas },
    { chave: 'votadas', icone: 'lucideUsers', valor: votadas },
    { chave: 'contaCriada', icone: 'lucideCalendar', valor: criada },
  ];
}
