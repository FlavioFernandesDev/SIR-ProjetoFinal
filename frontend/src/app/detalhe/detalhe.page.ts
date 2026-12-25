import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSpinner,
  IonTitle,
  IonToolbar,
  NavController,
  ToastController,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowUp, lucideClock, lucideMapPin, lucideTriangleAlert } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { CampusService } from '../core/campus.service';
import { EcraService } from '../core/ecra.service';
import { IdiomaService } from '../core/idioma.service';
import type { Reporte, ReporteDetalhe } from '../core/modelos';
import { NotificacoesService } from '../core/notificacoes.service';
import { ReportesService } from '../core/reportes.service';
import { ICONES_CATEGORIAS } from '../shared/categorias';
import { mensagemDeErro } from '../shared/erros';
import { FlagsComponent } from '../shared/flags.component';
import { fotoInteira, haQuantoTempo, textoLocal } from '../shared/formatos';
import { GuardarComponent } from '../shared/guardar.component';
import { MudarEstadoComponent } from '../shared/mudar-estado.component';

/** Tudo sobre uma avaria e o botão para votar. Qualquer pessoa a pode ver; para votar é preciso sessão. */
@Component({
  selector: 'app-detalhe',
  templateUrl: 'detalhe.page.html',
  styleUrls: ['detalhe.page.scss'],
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonSpinner,
    IonTitle,
    IonToolbar,
    NgIcon,
    NgTemplateOutlet,
    TranslatePipe,
    FlagsComponent,
    GuardarComponent,
    MudarEstadoComponent,
  ],
  viewProviders: [
    provideIcons({
      ...ICONES_CATEGORIAS,
      lucideArrowUp,
      lucideClock,
      lucideMapPin,
      lucideTriangleAlert,
    }),
  ],
})
export class DetalhePage {
  protected readonly auth = inject(AuthService);
  private readonly nav = inject(NavController);
  private readonly toasts = inject(ToastController);
  private readonly reportes = inject(ReportesService);
  protected readonly ecra = inject(EcraService);
  protected readonly idioma = inject(IdiomaService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly campus = inject(CampusService);
  /** Notas que a API escreve e a sua tradução (as outras são escritas pelos técnicos e ficam como estão). */
  protected readonly notasDaApi: Record<string, string> = {
    'Reporte criado': 'detalhe.criado',
    'Aprovado automaticamente': 'detalhe.aprovadoAuto',
  };

  protected readonly dados = this.reportes.detalhe(this.id);
  /** O que o cartão já sabia: a página abre logo preenchida e só o histórico chega depois. */
  private readonly doCartao = inject(Router).currentNavigation()?.extras.state?.['reporte'] as Reporte | undefined;
  /** Mantém o que já se vê enquanto se volta a pedir (ex.: depois de entrar), para a página não piscar. */
  protected readonly reporte = linkedSignal<
    ReporteDetalhe | undefined,
    (Reporte & Partial<ReporteDetalhe>) | undefined
  >({
    source: () => (this.dados.hasValue() ? this.dados.value().reporte : undefined),
    computation: (novo, anterior) => novo ?? anterior?.value ?? this.doCartao,
  });
  /** Do estado mais recente para o mais antigo (a API devolve pela ordem em que aconteceram). */
  protected readonly historico = computed(() => [...(this.reporte()?.historico ?? [])].reverse());
  /** 404, ou 400 quando o id do endereço não é válido. */
  protected readonly naoExiste = computed(() => {
    const erro = this.dados.error();
    return erro instanceof HttpErrorResponse && (erro.status === 404 || erro.status === 400);
  });

  protected readonly fotoFalhou = signal(false);
  protected readonly foto = computed(() => {
    const url = this.reporte()?.foto;
    return url && !this.fotoFalhou() ? fotoInteira(url) : null;
  });
  protected readonly local = computed(() => {
    const reporte = this.reporte();
    return reporte ? textoLocal(reporte.local, this.idioma.t) : '';
  });
  protected readonly quando = computed(() => {
    const reporte = this.reporte();
    return reporte ? haQuantoTempo(reporte.createdAt, this.idioma.locale()) : '';
  });
  private readonly formatoData = computed(
    () => new Intl.DateTimeFormat(this.idioma.locale(), { dateStyle: 'long', timeStyle: 'short' }),
  );

  protected readonly aVotar = signal(false);

  private readonly notificacoes = inject(NotificacoesService);
  /** A mudança de estado mais recente desta avaria que foi notificada. */
  private readonly ultimaMudanca = computed(() => this.notificacoes.lista().find((n) => n.reporte === this.id)?.id);

  constructor() {
    // Se o estado mudar com a página aberta, volta a pedir os dados: abrir a notificação não cria outra página.
    effect(() => {
      const id = this.ultimaMudanca();
      untracked(() => {
        const mudanca = this.notificacoes.lista().find((n) => n.id === id);
        const atual = this.reporte();
        if (mudanca && atual && mudanca.estado !== atual.estado) this.dados.reload();
      });
    });
  }

  protected data(valor: string): string {
    return this.formatoData().format(new Date(valor));
  }

  protected async votar(): Promise<void> {
    if (!this.auth.autenticado()) return this.abrirLogin();
    this.aVotar.set(true);
    try {
      const voto = await this.reportes.votar(this.id);
      this.reporte.update((r) => r && { ...r, ...voto });
      await this.mostrarToast(this.idioma.t(voto.jaVotei ? 'reportar.votoObrigado' : 'reportar.votoRetirado'));
    } catch (erro) {
      await this.mostrarToast(mensagemDeErro(erro, this.idioma.t));
      // Sessão expirada (o interceptor já a terminou).
      if (erro instanceof HttpErrorResponse && erro.status === 401) this.abrirLogin();
    } finally {
      this.aVotar.set(false);
    }
  }

  /** Depois de entrar (ou de desistir) volta a esta avaria. */
  private abrirLogin(): void {
    const url = `/avarias/${this.id}`;
    void this.nav.navigateForward('/login', { queryParams: { voltar: url, origem: url } });
  }

  private async mostrarToast(message: string): Promise<void> {
    const toast = await this.toasts.create({ message, duration: 3000, position: 'top', swipeGesture: 'vertical' });
    await toast.present();
  }
}
