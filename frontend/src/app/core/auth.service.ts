import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';

export interface Utilizador {
  id: string;
  nome: string;
  email: string;
  perfil: 'membro' | 'tecnico';
  /** URL da foto de perfil no Cloudinary (só vem se existir). */
  foto?: string;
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

/** O que se pode mudar no perfil; o que não vier fica como está. */
export interface AlteracoesPerfil {
  nome?: string;
  password?: string;
  /** Obrigatória em todas as alterações. */
  passwordAtual: string;
  foto?: File;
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

  readonly tecnico = computed(() => this.utilizador()?.perfil === 'tecnico');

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
    return httpResource<DadosPerfil>(() => (this.autenticado() ? `${this.url}/me` : undefined));
  }

  /** Falha (400) se não for a palavra-passe de quem tem sessão iniciada. */
  async confirmarPassword(password: string): Promise<void> {
    await firstValueFrom(this.http.post(`${this.url}/me/confirmar`, { password }));
  }

  /** Muda o perfil (multipart, por causa da foto) e a sessão guardada, para o cabeçalho mostrar logo o novo. */
  async atualizar(alteracoes: AlteracoesPerfil): Promise<void> {
    const corpo = new FormData();
    for (const [campo, valor] of Object.entries(alteracoes)) {
      if (valor !== undefined) corpo.append(campo, valor);
    }
    const { utilizador } = await firstValueFrom(this.http.patch<{ utilizador: Utilizador }>(`${this.url}/me`, corpo));
    const token = this.token();
    if (token) this.guardar({ token, utilizador });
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
