import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonInputPasswordToggle,
  IonTitle,
  IonToolbar,
  NavController,
  ToastController,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { IdiomaService } from '../core/idioma.service';
import { mensagemDeErro } from '../shared/erros';
import { igualAPassword } from '../shared/validadores';

/** Definições > Mudar palavra-passe. */
@Component({
  selector: 'app-palavra-passe',
  templateUrl: 'palavra-passe.page.html',
  styles: `
    form {
      max-width: 420px;
      margin: 0 auto;
    }
  `,
  imports: [
    ReactiveFormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonInputPasswordToggle,
    IonTitle,
    IonToolbar,
    TranslatePipe,
  ],
})
export class PalavraPassePage {
  private readonly auth = inject(AuthService);
  private readonly idioma = inject(IdiomaService);
  private readonly nav = inject(NavController);
  private readonly toasts = inject(ToastController);

  protected readonly form = new FormGroup({
    passwordAtual: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
    /** Não vai para a API. */
    confirmar: new FormControl('', { nonNullable: true, validators: [Validators.required, igualAPassword] }),
  });
  protected readonly aGuardar = signal(false);
  protected readonly erro = signal<string | null>(null);

  constructor() {
    // Mudar a palavra-passe nova depois de a confirmar tem de voltar a comparar as duas.
    const { password, confirmar } = this.form.controls;
    password.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => confirmar.updateValueAndValidity());
  }

  protected async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.aGuardar()) return;
    const { password, passwordAtual } = this.form.getRawValue();
    this.aGuardar.set(true);
    this.erro.set(null);
    try {
      await this.auth.atualizar({ password, passwordAtual });
      await this.nav.navigateBack('/tabs/definicoes');
      const toast = await this.toasts.create({
        message: this.idioma.t('palavraPasse.alterada'),
        duration: 2500,
        position: 'top',
        swipeGesture: 'vertical',
      });
      await toast.present();
    } catch (erro) {
      this.erro.set(mensagemDeErro(erro, this.idioma.t));
      // Sessão expirada (o interceptor já a terminou): entrar outra vez e voltar aqui.
      if (erro instanceof HttpErrorResponse && erro.status === 401) {
        void this.nav.navigateForward('/login', { queryParams: { voltar: '/tabs/definicoes/palavra-passe' } });
      }
    } finally {
      this.aGuardar.set(false);
    }
  }
}
