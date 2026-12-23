import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, computed, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom, type Observable } from 'rxjs';
import { io, type Socket } from 'socket.io-client';

import { environment } from '../../environments/environment';

import { AuthService } from './auth.service';
import type { Estado } from './modelos';

/** Mudança de estado de uma avaria do utilizador ou que ele guardou. */
export interface Notificacao {
  id: string;
  /** Id do reporte. */
  reporte: string;
  /** Título do reporte. */
  titulo: string;
  /** O estado para que passou. */
  estado: Estado;
  /** Data em ISO. */
  data: string;
  lida: boolean;
  /** `false` se a avaria foi rejeitada e não é do utilizador: fica a saber, mas não a pode ver. */
  podeAbrir?: boolean;
}

/** Abre a ligação em tempo real (os testes trocam-na por uma falsa). */
export const LIGAR_TEMPO_REAL = new InjectionToken<(token: string) => Pick<Socket, 'on' | 'disconnect'>>(
  'LIGAR_TEMPO_REAL',
  {
    providedIn: 'root',
    factory: () => (token) =>
      io(new URL(environment.apiUrl, location.origin).origin, {
        path: '/api/socket.io',
        auth: { token },
        forceNew: true, // ao trocar de conta não pode reutilizar a ligação da anterior
      }),
  },
);

/**
 * Notificações de quem tem sessão iniciada. A API guarda-as (para quem não tinha a app aberta)
 * e envia as novas em tempo real pelo Socket.IO.
 */
@Injectable({ providedIn: 'root' })
export class NotificacoesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly ligar = inject(LIGAR_TEMPO_REAL);
  private readonly url = `${environment.apiUrl}/notificacoes`;

  private readonly _lista = signal<Notificacao[]>([]);

  /** Mais recentes primeiro. */
  readonly lista = this._lista.asReadonly();
  readonly naoLidas = computed(() => this._lista().filter((n) => !n.lida).length);

  /** Só muda ao entrar, sair ou trocar de conta (e não ao editar o perfil). */
  private readonly token = computed(() => this.auth.token());

  constructor() {
    effect((aoLimpar) => {
      const token = this.token();
      untracked(() => this._lista.set([]));
      if (!token) return;

      void this.carregar(token);
      const socket = this.ligar(token);
      // Também ao voltar a ligar: traz o que mudou enquanto não havia ligação.
      socket.on('connect', () => void this.carregar(token));
      socket.on('notificacao', (n: Notificacao) => this.adicionar(n));
      aoLimpar(() => socket.disconnect());
    });
  }

  /** Se a avaria foi rejeitada, as notificações anteriores dela também deixam de abrir. */
  podeAbrir({ reporte }: Notificacao): boolean {
    return !this._lista().some((n) => n.reporte === reporte && n.podeAbrir === false);
  }

  adicionar(notificacao: Notificacao): void {
    this.juntar([notificacao]);
  }

  marcarLida(id: string): void {
    if (!this._lista().some((n) => n.id === id && !n.lida)) return;
    this._lista.update((lista) => lista.map((n) => (n.id === id ? { ...n, lida: true } : n)));
    void this.gravar(this.http.patch(`${this.url}/${id}/lida`, {}));
  }

  marcarTodasLidas(): void {
    this._lista.update((lista) => lista.map((n) => (n.lida ? n : { ...n, lida: true })));
    void this.gravar(this.http.patch(`${this.url}/lidas`, {}));
  }

  private async carregar(token: string): Promise<void> {
    try {
      const { notificacoes } = await firstValueFrom(this.http.get<{ notificacoes: Notificacao[] }>(this.url));
      if (this.token() === token) this.juntar(notificacoes); // entretanto pode ter saído
    } catch {
      // Sem rede: volta a pedir quando a ligação em tempo real voltar.
    }
  }

  /** Junta sem repetir. O que já foi lido aqui continua lido, mesmo que a resposta seja de antes. */
  private juntar(novas: readonly Notificacao[]): void {
    this._lista.update((lista) => {
      const porId = new Map(lista.map((n) => [n.id, n]));
      for (const n of novas) porId.set(n.id, { ...n, lida: n.lida || (porId.get(n.id)?.lida ?? false) });
      return [...porId.values()].sort((a, b) => b.data.localeCompare(a.data));
    });
  }

  private async gravar(pedido: Observable<unknown>): Promise<void> {
    try {
      await firstValueFrom(pedido);
    } catch {
      // Fica por ler na API e volta a aparecer assim da próxima vez que se abrir a app.
    }
  }
}
