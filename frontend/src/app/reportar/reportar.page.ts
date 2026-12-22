import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  type AbstractControl,
  type ValidationErrors,
  type ValidatorFn,
} from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonChip,
  IonContent,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  NavController,
  ToastController,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCamera, lucideCircleCheck, lucideRefreshCw, lucideTrash2 } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';

import { ReporteCardComponent } from '../avarias/reporte-card.component';
import { AuthService } from '../core/auth.service';
import { IdiomaService } from '../core/idioma.service';
import {
  BLOCOS,
  CATEGORIAS,
  LIMITES,
  PISOS,
  type Bloco,
  type Categoria,
  type NovoReporte,
  type Reporte,
} from '../core/modelos';
import { ReportesService } from '../core/reportes.service';
import { ICONE_CATEGORIA, ICONES_CATEGORIAS } from '../shared/categorias';
import { mensagemDeErro } from '../shared/erros';
import { textoLocal } from '../shared/formatos';
import { erroTamanhoFoto, erroTipoFoto, reduzirFoto } from '../shared/foto';
import { HeaderComponent } from '../shared/header.component';

/** Tamanho do texto sem contar espaços no início e no fim (o backend faz trim antes de validar). */
function tamanhoTexto(min: number, max: number): ValidatorFn {
  return (controlo: AbstractControl): ValidationErrors | null => {
    const n = String(controlo.value ?? '').trim().length;
    if (n < min) return { curto: true };
    if (n > max) return { longo: true };
    return null;
  };
}

@Component({
  selector: 'app-reportar',
  templateUrl: 'reportar.page.html',
  styleUrls: ['reportar.page.scss'],
  imports: [
    ReactiveFormsModule,
    IonContent,
    IonButton,
    IonChip,
    IonInput,
    IonTextarea,
    IonSelect,
    IonSelectOption,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    NgIcon,
    TranslatePipe,
    HeaderComponent,
    ReporteCardComponent,
  ],
  viewProviders: [
    provideIcons({ ...ICONES_CATEGORIAS, lucideCamera, lucideCircleCheck, lucideRefreshCw, lucideTrash2 }),
  ],
})
export class ReportarPage {
  protected readonly auth = inject(AuthService);
  protected readonly idioma = inject(IdiomaService);
  private readonly reportes = inject(ReportesService);
  private readonly toasts = inject(ToastController);
  private readonly router = inject(Router);
  private readonly nav = inject(NavController);
  private readonly conteudo = viewChild.required(IonContent);

  protected readonly categorias = CATEGORIAS;
  protected readonly blocos = BLOCOS;
  protected readonly pisos = PISOS;
  protected readonly limites = LIMITES;
  protected readonly iconeCategoria = ICONE_CATEGORIA;
  protected readonly textoLocal = textoLocal;

  protected readonly form = new FormGroup({
    titulo: new FormControl('', {
      nonNullable: true,
      validators: [tamanhoTexto(LIMITES.titulo.min, LIMITES.titulo.max)],
    }),
    descricao: new FormControl('', {
      nonNullable: true,
      validators: [tamanhoTexto(LIMITES.descricao.min, LIMITES.descricao.max)],
    }),
    categoria: new FormControl<Categoria | null>(null, Validators.required),
    bloco: new FormControl<Bloco | null>(null, Validators.required),
    piso: new FormControl<number | null>(null, Validators.required),
    sala: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(LIMITES.sala.max)] }),
  });

  protected textoPiso(piso: number | null): string | null {
    if (piso === null) return null;
    return piso === 0 ? this.idioma.t('local.rc') : this.idioma.t('local.piso', { piso });
  }

  /** Foto escolhida (já reduzida) e o URL para a pré-visualização. */
  protected readonly foto = signal<File | null>(null);
  protected readonly fotoUrl = signal<string | null>(null);
  /** Chave da mensagem (ver src/app/i18n). */
  protected readonly erroFoto = signal<string | null>(null);

  /** Reportes abertos no mesmo local e categoria: sugere-se votar em vez de duplicar. */
  protected readonly semelhantes = signal<Reporte[]>([]);
  protected readonly aVotar = signal<string | null>(null);

  protected readonly aEnviar = signal(false);
  /** Erro da API ao enviar. */
  protected readonly erro = signal<string | null>(null);
  /** O botão "Criar" só fica ativo com o formulário válido; por baixo diz-se o que falta. */
  private readonly estadoForm = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  /** Muda a cada tecla; o estado geral fica INVALID até ao último campo, por isso não chega. */
  private readonly valoresForm = toSignal(this.form.valueChanges);
  protected readonly formValido = computed(() => this.estadoForm() === 'VALID');
  protected readonly emFalta = computed(() => {
    this.valoresForm(); // recalcula a cada alteração do formulário
    const c = this.form.controls;
    const campos = ['categoria', 'titulo', 'descricao', 'bloco', 'piso', 'sala'] as const;
    return this.idioma.lista(
      campos.filter((nome) => c[nome].invalid).map((nome) => this.idioma.t(`reportar.campos.${nome}`)),
    );
  });
  protected readonly enviado = signal<Reporte | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.trocarPreVisualizacao(null));

    // Procura semelhantes quando o local ou a categoria mudam (com uma pausa para não pedir a cada tecla).
    this.form.valueChanges
      .pipe(
        map(() => this.localECategoria()),
        distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
        debounceTime(400),
        switchMap((procura) =>
          procura ? this.reportes.semelhantes(procura.local, procura.categoria).pipe(catchError(() => of([]))) : of([]),
        ),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((lista) => this.semelhantes.set(lista));
  }

  protected escolherCategoria(categoria: Categoria): void {
    const controlo = this.form.controls.categoria;
    controlo.setValue(categoria);
    controlo.markAsTouched();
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
    this.trocarPreVisualizacao(reduzida);
  }

  protected removerFoto(): void {
    this.foto.set(null);
    this.erroFoto.set(null);
    this.trocarPreVisualizacao(null);
  }

  protected async votar(reporte: Reporte): Promise<void> {
    this.aVotar.set(reporte.id);
    try {
      const { totalVotos, jaVotei } = await this.reportes.votar(reporte.id);
      this.semelhantes.update((lista) => lista.map((r) => (r.id === reporte.id ? { ...r, totalVotos, jaVotei } : r)));
      await this.mostrarToast(this.idioma.t(jaVotei ? 'reportar.votoObrigado' : 'reportar.votoRetirado'));
    } catch (erro) {
      await this.mostrarToast(mensagemDeErro(erro, this.idioma.t));
    } finally {
      this.aVotar.set(null);
    }
  }

  protected async enviar(): Promise<void> {
    this.erro.set(null);
    // O botão está desativado com o formulário inválido; isto cobre o Enter num campo.
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados: NovoReporte = {
      titulo: v.titulo.trim(),
      descricao: v.descricao.trim(),
      categoria: v.categoria as Categoria,
      local: { bloco: v.bloco as Bloco, piso: v.piso as number, sala: v.sala.trim() || undefined },
    };

    this.aEnviar.set(true);
    try {
      this.enviado.set(await this.reportes.criar(dados, this.foto()));
      this.limpar();
      void this.mostrarToast(this.idioma.t('reportar.criado'), 'top');
      await this.conteudo().scrollToTop(300);
    } catch (erro) {
      this.erro.set(mensagemDeErro(erro, this.idioma.t));
      // Sessão expirada (o interceptor já a terminou): entrar outra vez e voltar ao formulário,
      // que continua preenchido.
      if (erro instanceof HttpErrorResponse && erro.status === 401) {
        void this.nav.navigateForward(['/login'], { queryParams: { voltar: '/tabs/reportar' } });
      }
    } finally {
      this.aEnviar.set(false);
    }
  }

  /** Terminar sessão: sem conta não se pode reportar, por isso volta-se às avarias. */
  protected sair(): void {
    this.auth.sair();
    void this.router.navigateByUrl('/tabs/avarias');
  }

  protected novoReporte(): void {
    this.enviado.set(null);
  }

  protected verAvarias(): void {
    this.enviado.set(null);
    void this.router.navigateByUrl('/tabs/avarias');
  }

  private localECategoria(): { local: NovoReporte['local']; categoria: Categoria } | null {
    const { bloco, piso, categoria, sala } = this.form.getRawValue();
    if (!bloco || piso === null || !categoria) return null;
    return { local: { bloco, piso, sala: sala.trim() || undefined }, categoria };
  }

  private limpar(): void {
    this.form.reset();
    this.removerFoto();
    this.semelhantes.set([]);
    this.erro.set(null);
  }

  private trocarPreVisualizacao(ficheiro: File | null): void {
    const anterior = this.fotoUrl();
    if (anterior) URL.revokeObjectURL(anterior);
    this.fotoUrl.set(ficheiro ? URL.createObjectURL(ficheiro) : null);
  }

  private async mostrarToast(mensagem: string, position: 'top' | 'bottom' = 'bottom'): Promise<void> {
    const toast = await this.toasts.create({
      message: mensagem,
      duration: 2500,
      position,
      swipeGesture: 'vertical', // arrastar para o lado de onde veio fecha-o
    });
    await toast.present();
  }
}
