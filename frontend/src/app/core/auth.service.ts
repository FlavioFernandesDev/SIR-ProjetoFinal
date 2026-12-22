import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';

export interface Utilizador {
  id: string;
  nome: string;
  email: string;
  perfil: 'membro' | 'tecnico';
}

/** Resposta de POST /api/auth/login e /api/auth/registo. */
export interface Sessao {
  token: string;
  utilizador: Utilizador;
}

/** Resposta de GET /api/auth/me. */
export interface DadosPerfil {
  utilizador: Utilizador & { createdAt: string };
  /** `votadas` não conta os reportes do próprio. */
  estatisticas: { reportadas: number; votadas: number };
}

export const CHAVE_SESSAO = 'fmc-sessao';

/**
 * Sessão do utilizador. O token fica no localStorage para a sessão sobreviver a um refresh
 * (a API não usa cookies; o token vai no cabeçalho Authorization, ver auth.interceptor.ts).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;

  private readonly sessao = signal<Sessao | null>(lerSessao());

  readonly utilizador = computed(() => this.sessao()?.utilizador ?? null);
  readonly autenticado = computed(() => this.sessao() !== null);

  /** Token atual (para o interceptor). */
  token(): string | null {
    return this.sessao()?.token ?? null;
  }

  async entrar(email: string, password: string): Promise<void> {
    this.guardar(await firstValueFrom(this.http.post<Sessao>(`${this.url}/login`, { email, password })));
  }

  async registar(nome: string, email: string, password: string): Promise<void> {
    this.guardar(await firstValueFrom(this.http.post<Sessao>(`${this.url}/registo`, { nome, email, password })));
  }

  /** Dados para a página de perfil (sem sessão não faz o pedido). Tem de ser criado num campo de um componente. */
  dadosPerfil(): HttpResourceRef<DadosPerfil | undefined> {
    return httpResource<DadosPerfil>(() => (this.utilizador() ? `${this.url}/me` : undefined));
  }

  sair(): void {
    this.sessao.set(null);
    try {
      localStorage.removeItem(CHAVE_SESSAO);
    } catch {
      // Sem localStorage: não há nada para apagar.
    }
  }

  private guardar(sessao: Sessao): void {
    this.sessao.set(sessao);
    try {
      localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    } catch {
      // Sem localStorage (modo privado): a sessão só dura até fechar a página.
    }
  }
}

function lerSessao(): Sessao | null {
  try {
    const guardada = JSON.parse(localStorage.getItem(CHAVE_SESSAO) ?? 'null');
    return guardada?.token && guardada?.utilizador ? guardada : null;
  } catch {
    return null;
  }
}
