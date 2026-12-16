import { Injectable, signal } from '@angular/core';

/** Texto da pesquisa de avarias, partilhado entre a barra do topo (desktop) e a página Avarias. */
@Injectable({ providedIn: 'root' })
export class PesquisaService {
  readonly termo = signal('');
}
