import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import {
  IonButton,
  IonChip,
  IonContent,
  IonRefresher,
  IonLabel,
  IonRefresherContent,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLayoutGrid, lucideSearchX, lucideTriangleAlert } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { EcraService } from '../core/ecra.service';
import { IdiomaService } from '../core/idioma.service';
import { CATEGORIAS, type Categoria, type Estado, type Reporte } from '../core/modelos';
import { PesquisaService } from '../core/pesquisa.service';
import { ReportesService } from '../core/reportes.service';
import { ICONE_CATEGORIA, ICONES_CATEGORIAS } from '../shared/categorias';
import { normalizar } from '../shared/formatos';
import { HeaderComponent } from '../shared/header.component';
import { MudarEstadoComponent } from '../shared/mudar-estado.component';

import { ReporteCardComponent } from './reporte-card.component';
import { ReporteEsqueletoComponent } from './reporte-esqueleto.component';

@Component({
  selector: 'app-avarias',
  templateUrl: 'avarias.page.html',
  styleUrls: ['avarias.page.scss'],
  imports: [
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonLabel,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    IonChip,
    IonButton,
    NgIcon,
    TranslatePipe,
    ReporteCardComponent,
    ReporteEsqueletoComponent,
    HeaderComponent,
    MudarEstadoComponent,
  ],
  viewProviders: [provideIcons({ ...ICONES_CATEGORIAS, lucideLayoutGrid, lucideSearchX, lucideTriangleAlert })],
})
export class AvariasPage {
  private readonly idioma = inject(IdiomaService);
  protected readonly auth = inject(AuthService);

  protected readonly categorias = CATEGORIAS;
  protected readonly iconeCategoria = ICONE_CATEGORIA;
  protected readonly esqueletos = [1, 2, 3, 4, 5, 6];

  /** Filtro por categoria: é feito pela API. */
  protected readonly categoria = signal<Categoria | null>(null);
  /** Pesquisa por texto: a API ainda não a tem, por isso é feita aqui sobre os reportes recebidos. */
  protected readonly pesquisa = inject(PesquisaService).termo;
  /** No desktop a pesquisa está na barra do topo. */
  protected readonly ecra = inject(EcraService);

  /** Filtro por estado, só para os técnicos (os por aprovar têm a sua página). */
  protected readonly estados: Estado[] = ['Pendente', 'Em Curso', 'Resolvido'];
  private readonly estadoEscolhido = signal<Estado | null>(null);
  protected readonly estado = computed(() => (this.auth.tecnico() ? this.estadoEscolhido() : null));

  private readonly servico = inject(ReportesService);
  protected readonly lista = this.servico.lista(this.categoria, this.estado);

  private readonly pedidosTotais = this.estados.map((e) => this.servico.total(e, this.categoria));
  /** Mantém os números anteriores enquanto chegam os novos, para não piscarem. */
  private readonly totais = linkedSignal<number[] | undefined, number[] | undefined>({
    source: () => {
      const totais = this.pedidosTotais.map((p) => (p.hasValue() ? p.value().total : null));
      return totais.every((t) => t !== null) ? totais : undefined;
    },
    computation: (novos, anteriores) => novos ?? anteriores?.value,
  });
  protected readonly resumoEstados = computed(() => {
    const totais = this.totais();
    return [
      { valor: 'todos', texto: 'tecnico.todos', total: totais?.reduce((soma, n) => soma + n, 0) },
      ...this.estados.map((e, i) => ({ valor: e, texto: `estados.${e}`, total: totais?.[i] })),
    ];
  });

  /** Guarda a última lista recebida, para não piscar enquanto se carrega a próxima categoria. */
  private readonly ultimaLista = linkedSignal<Reporte[] | undefined, Reporte[] | undefined>({
    source: () => (this.lista.hasValue() ? this.lista.value().reportes : undefined),
    computation: (nova, anterior) => nova ?? anterior?.value,
  });

  protected readonly aCarregar = computed(() => this.lista.isLoading());
  protected readonly primeiraCarga = computed(() => this.aCarregar() && this.ultimaLista() === undefined);
  protected readonly erro = computed(() => (this.lista.error() && !this.aCarregar() ? this.lista.error() : null));

  protected readonly reportes = computed(() => {
    const todos = this.ultimaLista() ?? [];
    const termo = normalizar(this.pesquisa());
    if (!termo) return todos;
    return todos.filter((r) =>
      normalizar(
        [
          r.titulo,
          r.descricao,
          this.idioma.t(`categorias.${r.categoria}`),
          r.local.sala ?? '',
          this.idioma.t('local.bloco', { bloco: r.local.bloco }),
        ].join(' '),
      ).includes(termo),
    );
  });

  protected readonly temFiltros = computed(
    () => this.categoria() !== null || this.estado() !== null || this.pesquisa().trim() !== '',
  );

  protected readonly resumo = computed(() => {
    const n = this.reportes().length;
    return this.idioma.plural(this.temFiltros() ? 'avarias.encontradas' : 'avarias.resumo', n);
  });

  /** O "puxar para atualizar" fecha-se quando o pedido acaba. */
  private refresher: HTMLIonRefresherElement | null = null;

  constructor() {
    effect(() => {
      if (!this.aCarregar() && this.refresher) {
        this.refresher.complete();
        this.refresher = null;
      }
    });
  }

  protected escolherCategoria(categoria: Categoria | null): void {
    this.categoria.set(categoria);
  }

  protected escolherEstado(valor: unknown): void {
    this.estadoEscolhido.set(this.estados.find((e) => e === valor) ?? null);
  }

  protected pesquisar(evento: CustomEvent<{ value?: string | null }>): void {
    this.pesquisa.set(evento.detail.value ?? '');
  }

  protected limparFiltros(): void {
    this.categoria.set(null);
    this.estadoEscolhido.set(null);
    this.pesquisa.set('');
  }

  protected atualizar(evento: CustomEvent): void {
    this.refresher = evento.target as HTMLIonRefresherElement;
    this.lista.reload();
  }
}
