import { Injectable, computed, signal } from '@angular/core';

export interface Notificacao {
  id: string;
  titulo: string;
  texto: string;
  /** Data em ISO (ex.: createdAt de um evento da API). */
  data: string;
  lida: boolean;
}

/**
 * Notificações do utilizador (ex.: "A avaria que reportaste passou a Em Análise").
 * Para já a lista começa vazia; a componente de tempo real (Socket.IO) vai chamar `adicionar`.
 */
@Injectable({ providedIn: 'root' })
export class NotificacoesService {
  private readonly _lista = signal<Notificacao[]>([]);

  /** Mais recentes primeiro. */
  readonly lista = this._lista.asReadonly();
  readonly naoLidas = computed(() => this._lista().filter((n) => !n.lida).length);

  adicionar(notificacao: Omit<Notificacao, 'lida'>): void {
    this._lista.update((lista) => [{ ...notificacao, lida: false }, ...lista.filter((n) => n.id !== notificacao.id)]);
  }

  marcarLida(id: string): void {
    this._lista.update((lista) => lista.map((n) => (n.id === id ? { ...n, lida: true } : n)));
  }

  marcarTodasLidas(): void {
    this._lista.update((lista) => lista.map((n) => (n.lida ? n : { ...n, lida: true })));
  }
}
