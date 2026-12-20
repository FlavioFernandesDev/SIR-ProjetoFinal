import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonInputPasswordToggle,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { destinoSeguro } from '../core/auth.guard';
import { AuthService } from '../core/auth.service';
import { mensagemDeErro } from '../shared/erros';

type Modo = 'entrar' | 'registo';

/**
 * Página /login: entrar ou criar conta. Chega-se aqui ao abrir uma página que exige sessão
 * (ex.: Reportar, ver auth.guard.ts); depois de entrar volta-se a essa página (?voltar=...).
 */
@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styles: `
    .intro {
      margin: 0 0 var(--fmc-space-4);
      font-size: var(--fmc-text-sm);
    }

    .campos {
      margin-top: var(--fmc-space-6);
    }

    .conteudo {
      max-width: 420px;
      margin: 0 auto;
    }
  `,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonInput,
    IonInputPasswordToggle,
  ],
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destino = destinoSeguro(inject(ActivatedRoute).snapshot.queryParamMap.get('voltar'));

  protected readonly modo = signal<Modo>('entrar');
  protected readonly aEnviar = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly form = new FormGroup({
    nome: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  /** Desistir: volta às avarias (a página que pediu sessão não abre sem ela). */
  protected fechar(): void {
    void this.router.navigateByUrl('/tabs/avarias', { replaceUrl: true });
  }

  protected mudarModo(valor: unknown): void {
    const modo: Modo = valor === 'registo' ? 'registo' : 'entrar';
    this.modo.set(modo);
    this.erro.set(null);
    // O nome e a palavra-passe com 8 caracteres só se pedem ao criar conta (regras do backend).
    const { nome, password } = this.form.controls;
    nome.setValidators(
      modo === 'registo' ? [Validators.required, Validators.minLength(2), Validators.maxLength(80)] : [],
    );
    password.setValidators(modo === 'registo' ? [Validators.required, Validators.minLength(8)] : [Validators.required]);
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
      await this.router.navigateByUrl(this.destino, { replaceUrl: true });
    } catch (erro) {
      this.erro.set(mensagemDeErro(erro));
    } finally {
      this.aEnviar.set(false);
    }
  }
}
