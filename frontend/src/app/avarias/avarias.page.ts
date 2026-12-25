import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import {
  IonBadge,
  IonButton,
  IonCheckbox,
  IonContent,
  IonFooter,
  IonItem,
  IonList,
  IonListHeader,
  IonPopover,
  IonRadio,
  IonRadioGroup,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDownUp,
  lucideListFilter,
  lucideSearchX,
  lucideSquareCheckBig,
  lucideTriangleAlert,
} from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { CampusService } from '../core/campus.service';
import { EcraService } from '../core/ecra.service';
import { IdiomaService } from '../core/idioma.service';
import { ORDENS, type Estado, type Ordem, type Reporte } from '../core/modelos';
import { PesquisaService } from '../core/pesquisa.service';
import { ReportesService } from '../core/reportes.service';
import { AcoesSelecaoComponent } from '../shared/acoes-selecao.component';
import { normalizar } from '../shared/formatos';
import { HeaderComponent } from '../shared/header.component';
import { seguinte } from '../shared/mudar-estado.component';

import { ReporteCardComponent } from './reporte-card.component';
import { ReporteEsqueletoComponent } from './reporte-esqueleto.component';

/** Os estados que a lista mostra ao abrir: as resolvidas só aparecem a quem as pedir no filtro. */
const ESTADOS_INICIAIS: readonly Estado[] = ['Pendente', 'Em Curso'];

@Component({
  selector: 'app-avarias',
  templateUrl: 'avarias.page.html',
  styleUrls: ['avarias.page.scss'],
  imports: [
    IonBadge,
    IonButton,
    IonCheckbox,
    IonContent,
    IonFooter,
    IonItem,
    IonList,
    IonListHeader,
    IonPopover,
    IonRadio,
    IonRadioGroup,
    IonRefresher,
    IonRefresherContent,
    IonSearchbar,
    NgIcon,
    TranslatePipe,
    ReporteCardComponent,
    ReporteEsqueletoComponent,
    HeaderComponent,
    AcoesSelecaoComponent,
  ],
  viewProviders: [
    provideIcons({ lucideArrowDownUp, lucideListFilter, lucideSearchX, lucideSquareCheckBig, lucideTriangleAlert }),
  ],
})
export class AvariasPage {
  protected readonly idioma = inject(IdiomaService);
  protected readonly auth = inject(AuthService);

  private readonly campus = inject(CampusService);
  protected readonly opcoesCategoria = this.campus.categorias;
  /** Os rejeitados só os técnicos os podem pedir (quem os criou vê-os em "Meus reportes"). Os por aprovar têm a sua página. */
  protected readonly opcoesEstado = computed<Estado[]>(() => [
    'Pendente',
    'Em Curso',
    'Resolvido',
    ...(this.auth.tecnico() ? (['Rejeitado'] as const) : []),
  ]);
  protected readonly ordens = ORDENS;
  protected readonly esqueletos = [1, 2, 3, 4, 5, 6];

  /** Os filtros e a ordem são feitos pela API. Sem nenhum estado escolhido mostra todos, menos os por aprovar e os rejeitados. */
  protected readonly categorias = linkedSignal<readonly string[], readonly string[]>({
    source: this.opcoesCategoria,
    // Um técnico pode ter mudado as categorias: as que já não existem saem do filtro, senão a API recusava o pedido.
    computation: (opcoes, anterior) => {
      const escolhidas = anterior?.value ?? [];
      const validas = escolhidas.filter((c) => opcoes.includes(c));
      return validas.length === escolhidas.length ? escolhidas : validas; // a mesma lista não volta a fazer o pedido
    },
  });
  /**
   * Começa só com as avarias por resolver. Ao sair da conta de técnico perde-se o filtro que só ele pode usar,
   * senão a API recusava o pedido.
   */
  protected readonly estados = linkedSignal<Estado[], readonly Estado[]>({
    source: this.opcoesEstado,
    computation: (opcoes, anterior) => {
      if (!anterior) return ESTADOS_INICIAIS;
      const validos = anterior.value.filter((e) => opcoes.includes(e));
      return validos.length || !anterior.value.length ? validos : ESTADOS_INICIAIS;
    },
  });
  protected readonly ordem = signal<Ordem>('votos');
  protected readonly numeroFiltros = computed(() => this.categorias().length + this.estados().length);
  private readonly estadosIniciais = computed(
    () =>
      this.estados().length === ESTADOS_INICIAIS.length && ESTADOS_INICIAIS.every((e) => this.estados().includes(e)),
  );
  /** Se os filtros são diferentes dos iniciais, e por isso há o que limpar. */
  protected readonly filtrosMudados = computed(() => this.categorias().length > 0 || !this.estadosIniciais());

  /** Pesquisa por texto: a API ainda não a tem, por isso é feita aqui sobre os reportes recebidos. */
  protected readonly pesquisa = inject(PesquisaService).termo;
  /** No desktop a pesquisa está na barra do topo. */
  protected readonly ecra = inject(EcraService);

  protected readonly lista = inject(ReportesService).lista(() => ({
    categorias: this.categorias(),
    estados: this.estados(),
    ordem: this.ordem(),
  }));

  /** Guarda a última lista recebida, para não piscar enquanto se carrega a próxima. */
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
          this.idioma.categoria(r.categoria),
          r.local.sala ?? '',
          this.idioma.t('local.bloco', { bloco: r.local.bloco }),
        ].join(' '),
      ).includes(termo),
    );
  });

  /** Modo de seleção dos técnicos: os cartões passam a selecionar em vez de abrir. */
  protected readonly aSelecionar = signal(false);
  /** Ids das avarias que o técnico selecionou. As ações só contam com as que estão à vista. */
  protected readonly selecao = signal<readonly string[]>([]);
  protected readonly selecionados = computed(() =>
    this.auth.tecnico()
      ? this.reportes().filter((r) => this.selecao().includes(r.id) && seguinte(r.estado) !== undefined)
      : [],
  );

  protected readonly temFiltros = computed(() => this.filtrosMudados() || this.pesquisa().trim() !== '');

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

  protected alternarSelecao(): void {
    this.aSelecionar.update((ligado) => !ligado);
    this.selecao.set([]);
  }

  /** Depois de mudar tudo (ou de limpar) sai do modo de seleção; se algumas falharem, continuam selecionadas. */
  protected acabarSelecao(ids: string[]): void {
    this.selecao.set(ids);
    this.aSelecionar.set(ids.length > 0);
  }

  protected selecionar(id: string, selecionado: boolean): void {
    this.selecao.update((ids) => (selecionado ? [...ids, id] : ids.filter((i) => i !== id)));
  }

  protected alternarCategoria(categoria: string): void {
    this.categorias.update((lista) => alternar(lista, categoria));
  }

  protected alternarEstado(estado: Estado): void {
    this.estados.update((lista) => alternar(lista, estado));
  }

  /** Volta aos filtros iniciais. */
  protected limparEscolhas(): void {
    this.categorias.update((lista) => (lista.length ? [] : lista)); // já vazia: não volta a pedir a lista
    if (!this.estadosIniciais()) this.estados.set(ESTADOS_INICIAIS);
  }

  protected pesquisar(evento: CustomEvent<{ value?: string | null }>): void {
    this.pesquisa.set(evento.detail.value ?? '');
  }

  protected limparFiltros(): void {
    this.limparEscolhas();
    this.pesquisa.set('');
  }

  protected recarregar(): void {
    this.campus.atualizar();
    this.lista.reload();
  }

  protected atualizar(evento: CustomEvent): void {
    this.refresher = evento.target as HTMLIonRefresherElement;
    this.recarregar();
  }
}

/** Junta o valor à lista ou, se já lá estiver, tira-o. */
function alternar<T>(lista: readonly T[], valor: T): readonly T[] {
  return lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor];
}
