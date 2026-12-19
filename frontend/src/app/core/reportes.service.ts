import { httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable } from '@angular/core';

import { environment } from '../../environments/environment';

import type { Categoria, ListaReportes } from './modelos';

/** A API devolve no máximo 100 por página. */
export const LIMITE_LISTA = 100;

@Injectable({ providedIn: 'root' })
export class ReportesService {
  readonly url = `${environment.apiUrl}/reportes`;

  /**
   * Lista de reportes que se volta a pedir sozinha quando a categoria muda.
   * Tem de ser criada no contexto de injeção de um componente (ex.: num campo da classe).
   */
  lista(categoria: () => Categoria | null): HttpResourceRef<ListaReportes | undefined> {
    return httpResource<ListaReportes>(() => {
      const params: Record<string, string | number> = { limite: LIMITE_LISTA };
      const escolhida = categoria();
      if (escolhida) params['categoria'] = escolhida;
      return { url: this.url, params };
    });
  }
}
