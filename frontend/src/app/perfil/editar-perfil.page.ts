import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators, type ValidatorFn } from '@angular/forms';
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
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCamera } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { IdiomaService } from '../core/idioma.service';
import { AvatarComponent } from '../shared/avatar.component';
import { mensagemDeErro } from '../shared/erros';
import { erroTamanhoFoto, erroTipoFoto, reduzirFoto } from '../shared/foto';
import { igualAPassword } from '../shared/validadores';

/** A palavra-passe atual só é precisa para a mudar. */
const obrigatoriaParaMudar: ValidatorFn = (controlo) =>
  controlo.parent?.get('password')?.value && !controlo.value ? { required: true } : null;

/** Mudar a foto, o nome e a palavra-passe (abre no lápis do perfil). Vai tudo num só pedido. */
@Component({
  selector: 'app-editar-perfil',
  templateUrl: 'editar-perfil.page.html',
  styles: `
    form {
      max-width: 420px;
      margin: 0 auto;
    }

    .foto {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--fmc-space-3);
      margin-bottom: var(--fmc-space-2);
    }

    app-avatar {
      --tamanho: 96px;
    }

    ion-button ng-icon {
      margin-inline-end: var(--fmc-space-2);
    }

    h2 {
      margin: var(--fmc-space-4) 0 0;
      font-size: var(--fmc-text-base);
    }

    .ajuda {
      margin: calc(-1 * var(--fmc-space-2)) 0 0;
      font-size: var(--fmc-text-xs);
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
    NgIcon,
    TranslatePipe,
    AvatarComponent,
  ],
  viewProviders: [provideIcons({ lucideCamera })],
})
export class EditarPerfilPage {
  protected readonly auth = inject(AuthService);
  private readonly idioma = inject(IdiomaService);
  private readonly nav = inject(NavController);
  private readonly toasts = inject(ToastController);

  protected readonly form = new FormGroup({
    nome: new FormControl(this.auth.utilizador()?.nome ?? '', {
      nonNullable: true,
      // Pelo menos 2 letras sem contar os espaços à volta (regra do backend).
      validators: [Validators.required, Validators.pattern(/^\s*\S.*\S\s*$/), Validators.maxLength(80)],
    }),
    passwordAtual: new FormControl('', { nonNullable: true, validators: [obrigatoriaParaMudar] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.minLength(8)] }),
    /** Não vai para a API. */
    confirmar: new FormControl('', { nonNullable: true, validators: [igualAPassword] }),
  });
  private readonly valores = toSignal(this.form.valueChanges, { initialValue: this.form.value });

  /** Foto nova, ainda por enviar, e o endereço local para a ver. */
  private readonly foto = signal<File | null>(null);
  protected readonly fotoUrl = signal<string | null>(null);
  /** Chave da mensagem (ver src/app/i18n). */
  protected readonly erroFoto = signal<string | null>(null);

  protected readonly aGuardar = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly mudou = computed(() => {
    const { nome, password, confirmar } = this.valores();
    return this.foto() !== null || nome?.trim() !== this.auth.utilizador()?.nome || !!password || !!confirmar;
  });

  constructor() {
    const { password, passwordAtual, confirmar } = this.form.controls;
    // Os outros dois campos dependem da palavra-passe nova.
    password.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      passwordAtual.updateValueAndValidity();
      confirmar.updateValueAndValidity();
    });
    inject(DestroyRef).onDestroy(() => this.verFoto(null));
  }

  protected async fotoEscolhida(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const ficheiro = input.files?.[0];
    input.value = ''; // permite escolher a mesma foto outra vez
    if (!ficheiro) return;

    const erroTipo = erroTipoFoto(ficheiro);
    if (erroTipo) {
      this.erroFoto.set(erroTipo);
      return;
    }
    const reduzida = await reduzirFoto(ficheiro);
    const erroTamanho = erroTamanhoFoto(reduzida);
    this.erroFoto.set(erroTamanho);
    if (erroTamanho) return;
    this.foto.set(reduzida);
    this.verFoto(reduzida);
  }

  protected async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.aGuardar() || !this.mudou()) return;
    const { nome, password, passwordAtual } = this.form.getRawValue();
    this.aGuardar.set(true);
    this.erro.set(null);
    try {
      await this.auth.atualizar({
        nome: nome.trim(),
        ...(password && { password, passwordAtual }),
        foto: this.foto() ?? undefined,
      });
      await this.nav.navigateBack('/perfil', { replaceUrl: true });
      const toast = await this.toasts.create({
        message: this.idioma.t('editarPerfil.guardado'),
        duration: 2500,
        position: 'top',
        swipeGesture: 'vertical',
      });
      await toast.present();
    } catch (erro) {
      this.erro.set(mensagemDeErro(erro, this.idioma.t));
      // Sessão expirada (o interceptor já a terminou): entrar outra vez e voltar aqui.
      if (erro instanceof HttpErrorResponse && erro.status === 401) {
        void this.nav.navigateForward('/login', { queryParams: { voltar: '/perfil/editar' } });
      }
    } finally {
      this.aGuardar.set(false);
    }
  }

  private verFoto(foto: File | null): void {
    const anterior = this.fotoUrl();
    if (anterior) URL.revokeObjectURL(anterior);
    this.fotoUrl.set(foto && URL.createObjectURL(foto));
  }
}
