import { Component, inject, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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

import { AuthService } from '../core/auth.service';

import { mensagemDeErro } from './erros';

type Modo = 'entrar' | 'registo';

/**
 * Entrar ou criar conta. Mostra-se dentro de um ion-modal (ex.: no ecrã Reportar).
 * Emite `entrou` quando a sessão fica iniciada e `fechar` quando o utilizador desiste.
 */
@Component({
  selector: 'app-entrar',
  templateUrl: 'entrar.component.html',
  // Dentro de um ion-modal, o componente tem de ser uma "página" do Ionic para o ion-content ocupar o espaço.
  host: { class: 'ion-page' },
  styles: `
    .intro {
      margin: 0 0 var(--fmc-space-4);
      font-size: var(--fmc-text-sm);
    }

    .campos {
      margin-top: var(--fmc-space-6);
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
export class EntrarComponent {
  private readonly auth = inject(AuthService);

  readonly entrou = output<void>();
  readonly fechar = output<void>();

  protected readonly modo = signal<Modo>('entrar');
  protected readonly aEnviar = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly form = new FormGroup({
    nome: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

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
      this.entrou.emit();
    } catch (erro) {
      this.erro.set(mensagemDeErro(erro));
    } finally {
      this.aEnviar.set(false);
    }
  }
}
