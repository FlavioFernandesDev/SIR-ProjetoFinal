import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, map, type Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import { AuthService } from './auth.service';
import type { Categoria, ListaReportes, Local, NovoReporte, Reporte, ReporteDetalhe } from './modelos';

/** A API devolve no máximo 100 por página. */
export const LIMITE_LISTA = 100;

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  readonly url = `${environment.apiUrl}/reportes`;

  /** Sobe sempre que se cria um reporte ou se vota: as listas voltam a pedir os dados. */
  private readonly versao = signal(0);

  /**
   * Lista de reportes que se volta a pedir sozinha quando a categoria muda
   * (ou depois de criar/votar, ou de entrar/sair: o "já votei" depende da sessão). Tem de ser criada num campo de um componente.
   */
  lista(categoria: () => Categoria | null): HttpResourceRef<ListaReportes | undefined> {
    return httpResource<ListaReportes>(() => {
      this.versao();
      this.auth.utilizador();
      const params: Record<string, string | number> = { limite: LIMITE_LISTA };
      const escolhida = categoria();
      if (escolhida) params['categoria'] = escolhida;
      return { url: this.url, params };
    });
  }

  /** Reportes criados por quem tem sessão iniciada (sem sessão não faz o pedido). */
  meus(): HttpResourceRef<ListaReportes | undefined> {
    return httpResource<ListaReportes>(() => {
      this.versao();
      return this.auth.utilizador() ? { url: `${this.url}/meus`, params: { limite: LIMITE_LISTA } } : undefined;
    });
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
    corpo.append('descricao', dados.descricao);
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
