import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { firstValueFrom, map, type Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import { AuthService } from './auth.service';
import type { Categoria, Estado, Filtros, ListaReportes, Local, NovoReporte, Reporte, ReporteDetalhe } from './modelos';

/** A API devolve no máximo 100 por página. */
export const LIMITE_LISTA = 100;

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  readonly url = `${environment.apiUrl}/reportes`;

  /** Sobe sempre que se cria um reporte ou se vota: as listas voltam a pedir os dados. */
  private readonly versao = signal(0);

  /** O que se guardou ou retirou desde que se abriu a app: todos os cartões mudam logo, sem voltar a pedir as listas. */
  private readonly guardadosAgora = linkedSignal<string | undefined, ReadonlyMap<string, boolean>>({
    source: () => this.auth.utilizador()?.id, // outra conta tem outros guardados
    computation: () => new Map(),
  });

  /**
   * Lista de reportes que se volta a pedir sozinha quando os filtros ou a ordem mudam
   * (ou depois de criar/votar, ou de entrar/sair: o "já votei" depende da sessão). Tem de ser criada num campo de um componente.
   */
  lista(filtros: () => Filtros): HttpResourceRef<ListaReportes | undefined> {
    return httpResource<ListaReportes>(() => {
      this.versao();
      this.auth.utilizador();
      const { categorias, estados, ordem } = filtros();
      const params: Record<string, string | number | readonly string[]> = { limite: LIMITE_LISTA };
      if (categorias.length) params['categoria'] = categorias;
      if (estados.length) params['estado'] = estados;
      if (ordem !== 'votos') params['ordem'] = ordem; // por votos é o que a API faz por omissão
      return { url: this.url, params };
    });
  }

  /** Reportes à espera de aprovação; só se pede para os técnicos. É um só para a página e para os contadores. */
  readonly porAprovar = httpResource<ListaReportes>(() => {
    this.auth.utilizador();
    const params = { limite: LIMITE_LISTA, estado: 'Em Revisão' satisfies Estado };
    return this.auth.tecnico() ? { url: this.url, params } : undefined;
  });
  readonly totalPorAprovar = computed(() => (this.porAprovar.hasValue() ? this.porAprovar.value().total : 0));

  /** Só técnicos: aprova, rejeita, começa ou resolve (a API só aceita os passos permitidos). */
  async mudarEstado(id: string, estado: Estado, nota?: string): Promise<ReporteDetalhe> {
    try {
      const resposta = await firstValueFrom(
        this.http.patch<{ reporte: ReporteDetalhe }>(`${this.url}/${id}/estado`, { estado, nota }),
      );
      return resposta.reporte;
    } finally {
      // Também se falhar: o mais provável é outro técnico já o ter mudado.
      this.versao.update((v) => v + 1);
      this.porAprovar.reload();
    }
  }

  /** Muda vários de uma vez e só volta a pedir as listas no fim. Devolve os ids dos que falharam. */
  async mudarEstados(ids: readonly string[], estado: Estado, nota?: string): Promise<string[]> {
    const respostas = await Promise.allSettled(
      ids.map((id) => firstValueFrom(this.http.patch(`${this.url}/${id}/estado`, { estado, nota }))),
    );
    this.versao.update((v) => v + 1);
    this.porAprovar.reload();
    return ids.filter((_, i) => respostas[i].status === 'rejected');
  }

  /** Reportes criados por quem tem sessão iniciada (sem sessão não faz o pedido). */
  meus(): HttpResourceRef<ListaReportes | undefined> {
    return httpResource<ListaReportes>(() => {
      this.versao();
      return this.auth.utilizador() ? { url: `${this.url}/meus`, params: { limite: LIMITE_LISTA } } : undefined;
    });
  }

  /** Reportes que quem tem sessão iniciada guardou (sem sessão não faz o pedido). */
  guardados(): HttpResourceRef<ListaReportes | undefined> {
    return httpResource<ListaReportes>(() =>
      this.auth.utilizador() ? { url: `${this.url}/guardados`, params: { limite: LIMITE_LISTA } } : undefined,
    );
  }

  estaGuardado(reporte: Reporte): boolean {
    return this.auth.autenticado() && (this.guardadosAgora().get(reporte.id) ?? reporte.guardado ?? false);
  }

  /** Quantas pessoas guardaram, já a contar com o que se guardou ou retirou agora. */
  totalGuardados(reporte: Reporte): number {
    return (reporte.totalGuardados ?? 0) + Number(this.estaGuardado(reporte)) - Number(reporte.guardado ?? false);
  }

  /** Guarda ou retira dos guardados. Muda logo no ecrã e, se a API falhar, volta ao que estava. */
  async guardar(reporte: Reporte, guardado: boolean): Promise<void> {
    const marcar = (valor: boolean) => this.guardadosAgora.update((mapa) => new Map(mapa).set(reporte.id, valor));
    const url = `${this.url}/${reporte.id}/guardar`;
    marcar(guardado);
    try {
      await firstValueFrom(guardado ? this.http.put(url, {}) : this.http.delete(url));
    } catch (erro) {
      marcar(!guardado);
      throw erro;
    }
  }

  /** Um reporte com o histórico (volta a pedir ao entrar/sair, por causa do "já votei"). */
  detalhe(id: string): HttpResourceRef<{ reporte: ReporteDetalhe } | undefined> {
    return httpResource<{ reporte: ReporteDetalhe }>(() => {
      this.auth.utilizador();
      return `${this.url}/${encodeURIComponent(id)}`;
    });
  }

  /**
   * Cria um reporte (precisa de sessão). Vai sempre como multipart/form-data, com ou sem foto;
   * os campos do local seguem o formato que a API espera: local[bloco], local[piso], local[sala].
   */
  async criar(dados: NovoReporte, foto: File | null): Promise<Reporte> {
    const corpo = new FormData();
    corpo.append('titulo', dados.titulo);
    if (dados.descricao) corpo.append('descricao', dados.descricao);
    corpo.append('categoria', dados.categoria);
    corpo.append('local[bloco]', dados.local.bloco);
    corpo.append('local[piso]', String(dados.local.piso));
    if (dados.local.sala) corpo.append('local[sala]', dados.local.sala);
    if (foto) corpo.append('foto', foto);

    const resposta = await firstValueFrom(this.http.post<{ reporte: Reporte }>(this.url, corpo));
    this.versao.update((v) => v + 1);
    return resposta.reporte;
  }

  /** Reportes abertos no mesmo local e categoria (para votar em vez de duplicar). */
  semelhantes(local: Local, categoria: Categoria): Observable<Reporte[]> {
    const params: Record<string, string | number> = { bloco: local.bloco, piso: local.piso, categoria };
    if (local.sala) params['sala'] = local.sala;
    return this.http
      .get<{ total: number; reportes: Reporte[] }>(`${this.url}/semelhantes`, { params })
      .pipe(map((r) => r.reportes));
  }

  /** "Também me afeta": vota ou, se já votou, retira o voto. */
  async votar(id: string): Promise<{ totalVotos: number; jaVotei: boolean }> {
    const resposta = await firstValueFrom(
      this.http.post<{ totalVotos: number; jaVotei: boolean }>(`${this.url}/${id}/votos`, {}),
    );
    this.versao.update((v) => v + 1);
    return resposta;
  }
}
