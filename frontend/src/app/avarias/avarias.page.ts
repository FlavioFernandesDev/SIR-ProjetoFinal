import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import {
  IonButton,
  IonChip,
  IonContent,
  IonHeader,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSkeletonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLayoutGrid, lucideSearchX, lucideTriangleAlert } from '@ng-icons/lucide';

import { CATEGORIAS, type Categoria, type Reporte } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';
import { ICONE_CATEGORIA, ICONES_CATEGORIAS } from '../shared/categorias';
import { normalizar } from '../shared/formatos';
import { MarcaComponent } from '../shared/marca.component';

import { ReporteCardComponent } from './reporte-card.component';

@Component({
  selector: 'app-avarias',
  templateUrl: 'avarias.page.html',
  styleUrls: ['avarias.page.scss'],
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonSearchbar,
    IonChip,
    IonSkeletonText,
    IonButton,
    NgIcon,
    ReporteCardComponent,
    MarcaComponent,
  ],
  viewProviders: [provideIcons({ ...ICONES_CATEGORIAS, lucideLayoutGrid, lucideSearchX, lucideTriangleAlert })],
})
export class AvariasPage {
  protected readonly categorias = CATEGORIAS;
  protected readonly iconeCategoria = ICONE_CATEGORIA;
  protected readonly esqueletos = [1, 2, 3, 4, 5, 6];

  /** Filtro por categoria: é feito pela API. */
  protected readonly categoria = signal<Categoria | null>(null);
  /** Pesquisa por texto: a API ainda não a tem, por isso é feita aqui sobre os reportes recebidos. */
  protected readonly pesquisa = signal('');

  protected readonly lista = inject(ReportesService).lista(this.categoria);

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
      normalizar([r.titulo, r.descricao, r.categoria, r.local.sala ?? '', `bloco ${r.local.bloco}`].join(' ')).includes(
        termo,
      ),
    );
  });

  protected readonly temFiltros = computed(() => this.categoria() !== null || this.pesquisa().trim() !== '');

  protected readonly resumo = computed(() => {
    const n = this.reportes().length;
    if (this.temFiltros()) return n === 1 ? '1 avaria encontrada' : `${n} avarias encontradas`;
    return `${n === 1 ? '1 avaria' : `${n} avarias`}, primeiro as que afetam mais pessoas`;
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

  protected pesquisar(evento: CustomEvent<{ value?: string | null }>): void {
    this.pesquisa.set(evento.detail.value ?? '');
  }

  protected limparFiltros(): void {
    this.categoria.set(null);
    this.pesquisa.set('');
  }

  protected atualizar(evento: CustomEvent): void {
    this.refresher = evento.target as HTMLIonRefresherElement;
    this.lista.reload();
  }
}
