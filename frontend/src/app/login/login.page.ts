import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonToolbar,
  IonContent,
  IonInput,
  IonInputPasswordToggle,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonSegmentContent,
  IonSegmentView,
  NavController,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { destinoSeguro } from '../core/auth.guard';
import { AuthService } from '../core/auth.service';
import { IdiomaService } from '../core/idioma.service';
import { mensagemDeErro } from '../shared/erros';
import { MarcaComponent } from '../shared/marca.component';
import { igualAPassword } from '../shared/validadores';

type Modo = 'entrar' | 'registo';

/**
 * Página /login: entrar ou criar conta. Chega-se aqui ao abrir uma página que exige sessão
 * (ex.: Reportar, ver auth.guard.ts); depois de entrar volta-se a essa página (?voltar=...).
 */
@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styles: `
    /* Fundo opaco: a toolbar é transparente e, na transição, via-se a página de trás. */
    :host {
      background: var(--ion-background-color);
    }

    /* No topo só a seta: toolbar transparente e sem a linha por baixo. */
    .sem-barra ion-toolbar {
      --background: transparent;
      --border-width: 0;
    }

    .voltar {
      --padding-start: 0;
      --padding-end: 0;
      --border-radius: 50%;
      --color: var(--fmc-text);
      width: 40px;
      height: 40px;
      margin: 0;
    }

    /* Logo, título e formulário numa coluna centrada. */
    .conteudo {
      max-width: 420px;
      margin: 0 auto;
      padding-top: var(--fmc-space-4);
    }

    .topo {
      display: flex;
      justify-content: center;
      margin-bottom: var(--fmc-space-8);
    }

    /* Desktop: o logo já está na barra do topo e a seta alinha-se com o formulário. */
    @media (min-width: 992px) {
      .topo app-marca {
        display: none;
      }

      .topo {
        margin: 0;
      }
    }

    .explicacao {
      margin: var(--fmc-space-4) 0 0;
      font-size: var(--fmc-text-sm);
      text-align: center;
    }

    /* A vista corta o que sai dos limites: a folga (compensada na margem) deixa ver os rótulos e o foco. */
    ion-segment-view {
      margin: var(--fmc-space-4) calc(-1 * var(--fmc-space-2)) 0;
    }

    .campos {
      padding: var(--fmc-space-2);
    }
  `,
  imports: [
    ReactiveFormsModule,
    IonButton,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonSegmentContent,
    IonSegmentView,
    IonLabel,
    IonInput,
    IonInputPasswordToggle,
    IonHeader,
    IonToolbar,
    IonButtons,
    NgIcon,
    TranslatePipe,
    MarcaComponent,
  ],
  viewProviders: [provideIcons({ lucideArrowLeft })],
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly nav = inject(NavController);
  private readonly idioma = inject(IdiomaService);
  private readonly parametros = inject(ActivatedRoute).snapshot.queryParamMap;
  /** Para onde ir depois de entrar. */
  private readonly destino = destinoSeguro(this.parametros.get('voltar'));
  /** Para onde vai a seta: a página onde se estava (sem ela, as avarias). */
  private readonly origem = destinoSeguro(this.parametros.get('origem'));

  protected readonly modos: Modo[] = ['entrar', 'registo'];
  protected readonly modo = signal<Modo>('entrar');
  protected readonly aEnviar = signal(false);
  protected readonly erro = signal<string | null>(null);
  /** A ajuda "Pelo menos 8 caracteres." só aparece depois de se tocar no campo. */
  protected readonly tocouPassword = signal(false);

  protected readonly form = new FormGroup({
    nome: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    /** Só ao criar conta; não vai para a API. */
    confirmar: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    // Mudar a palavra-passe depois de a confirmar tem de voltar a comparar as duas.
    const { password, confirmar } = this.form.controls;
    password.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => confirmar.updateValueAndValidity());
  }

  /** Desistir: volta à página de onde se veio (não à que pediu sessão, que não abre sem ela). */
  protected voltar(): void {
    void this.nav.navigateBack(this.origem, { replaceUrl: true });
  }

  protected mudarModo(valor: unknown): void {
    const modo: Modo = valor === 'registo' ? 'registo' : 'entrar';
    this.modo.set(modo);
    this.erro.set(null);
    this.tocouPassword.set(false);
    // O nome, a confirmação e a palavra-passe com 8 caracteres só se pedem ao criar conta (regras do backend).
    const { nome, password, confirmar } = this.form.controls;
    nome.setValidators(
      modo === 'registo' ? [Validators.required, Validators.minLength(2), Validators.maxLength(80)] : [],
    );
    password.setValidators(modo === 'registo' ? [Validators.required, Validators.minLength(8)] : [Validators.required]);
    confirmar.setValidators(modo === 'registo' ? [igualAPassword] : []);
    confirmar.reset();
    // Cada opção tem os seus campos: passa para os outros o que já se escreveu.
    this.form.patchValue(this.form.getRawValue());
    nome.updateValueAndValidity();
    password.updateValueAndValidity();
  }

  protected async enviar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nome, email, password } = this.form.getRawValue();
    this.aEnviar.set(true);
    this.erro.set(null);
    try {
      if (this.modo() === 'registo') await this.auth.registar(nome.trim(), email.trim(), password);
      else await this.auth.entrar(email.trim(), password);
      // replaceUrl: o login sai do histórico, senão o "voltar" da página seguinte abria-o outra vez.
      await this.nav.navigateBack(this.destino, { replaceUrl: true });
    } catch (erro) {
      this.erro.set(mensagemDeErro(erro, this.idioma.t));
    } finally {
      this.aEnviar.set(false);
    }
  }
}
