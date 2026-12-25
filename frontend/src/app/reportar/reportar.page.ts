import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, effect, inject, signal, viewChild } from '@angular/core';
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
import { CampusService } from '../core/campus.service';
import { IdiomaService } from '../core/idioma.service';
import { LIMITES, type NovoReporte, type Reporte, type Sala } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';
import { ICONES_CATEGORIAS } from '../shared/categorias';
import { mensagemDeErro } from '../shared/erros';
import { normalizar, textoLocal, textoPiso } from '../shared/formatos';
import { erroTamanhoFoto, erroTipoFoto, reduzirFoto } from '../shared/foto';
import { HeaderComponent } from '../shared/header.component';

/** Quantas salas se sugerem de cada vez. */
const MAXIMO_SUGESTOES = 5;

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
  protected readonly idioma = inject(IdiomaService);
  private readonly reportes = inject(ReportesService);
  private readonly toasts = inject(ToastController);
  private readonly nav = inject(NavController);
  private readonly conteudo = viewChild.required(IonContent);

  protected readonly campus = inject(CampusService);
  protected readonly limites = LIMITES;
  protected readonly textoLocal = textoLocal;

  protected readonly form = new FormGroup({
    titulo: new FormControl('', {
      nonNullable: true,
      validators: [tamanhoTexto(LIMITES.titulo.min, LIMITES.titulo.max)],
    }),
    descricao: new FormControl('', {
      nonNullable: true,
      validators: [tamanhoTexto(0, LIMITES.descricao.max)],
    }),
    categoria: new FormControl<string | null>(null, Validators.required),
    bloco: new FormControl<string | null>(null, Validators.required),
    piso: new FormControl<number | null>(null, Validators.required),
    sala: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(LIMITES.sala.max)] }),
  });

  protected textoPiso(piso: number | null): string | null {
    return piso === null ? null : textoPiso(piso, this.idioma.t);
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
  /** Os pisos do bloco escolhido; sem bloco não há nenhum. */
  protected readonly pisos = computed(() => {
    this.valoresForm();
    const bloco = this.form.controls.bloco.value;
    return bloco ? this.campus.pisosDe(bloco) : [];
  });
  /** Salas conhecidas que combinam com o que já se escreveu e com o bloco e o piso escolhidos. */
  protected readonly sugestoes = computed(() => {
    this.valoresForm();
    const { bloco, piso, sala } = this.form.getRawValue();
    const termo = normalizar(sala);
    return this.campus
      .salas()
      .filter(
        (s) =>
          (!bloco || s.bloco === bloco) &&
          (piso === null || s.piso === piso) &&
          s.nome !== sala.trim() &&
          normalizar(s.nome).includes(termo),
      )
      .slice(0, MAXIMO_SUGESTOES);
  });
  protected readonly aSugerir = signal(false);
  protected readonly enviado = signal<Reporte | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.trocarPreVisualizacao(null));

    // O que já não existe tem de se escolher outra vez: um técnico pode mudar as opções com o formulário aberto,
    // e ao trocar de bloco o piso escolhido pode não existir no novo.
    effect(() => {
      // Lidos sempre, mesmo com o formulário vazio, para o effect voltar a correr quando mudarem.
      const [categorias, blocos, pisos] = [this.campus.categorias(), this.campus.blocos(), this.pisos()];
      const { categoria, bloco, piso } = this.form.controls;
      if (categoria.value && !categorias.includes(categoria.value)) categoria.reset();
      if (bloco.value && !blocos.includes(bloco.value)) bloco.reset();
      if (piso.value !== null && (!bloco.value || !pisos.includes(piso.value))) piso.reset();
    });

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

  ionViewWillEnter(): void {
    this.campus.atualizar();
  }

  /** A sala diz também o bloco e o piso, se ainda não estiverem escolhidos. */
  protected escolherSala(sala: Sala): void {
    this.form.patchValue({ bloco: sala.bloco, piso: sala.piso, sala: sala.nome });
    this.aSugerir.set(false);
  }

  /** Fecha as sugestões ao sair do campo, mas não ao passar do campo para elas. */
  protected sairDaSala(evento: FocusEvent): void {
    const grupo = evento.currentTarget as HTMLElement;
    if (!grupo.contains(evento.relatedTarget as Node | null)) this.aSugerir.set(false);
  }

  protected escolherCategoria(categoria: string): void {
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
      descricao: v.descricao.trim() || undefined,
      categoria: v.categoria as string,
      local: { bloco: v.bloco as string, piso: v.piso as number, sala: v.sala.trim() || undefined },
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
      } else {
        this.campus.atualizar(); // o erro pode ser de uma opção que já não existe
      }
    } finally {
      this.aEnviar.set(false);
    }
  }

  protected novoReporte(): void {
    this.enviado.set(null);
  }

  /** Pode ainda não estar nas avarias (se faltar a aprovação), mas já está nos reportes de quem o criou. */
  protected verMeusReportes(): void {
    this.enviado.set(null);
    void this.nav.navigateForward('/definicoes/meus-reportes');
  }

  private localECategoria(): { local: NovoReporte['local']; categoria: string } | null {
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
