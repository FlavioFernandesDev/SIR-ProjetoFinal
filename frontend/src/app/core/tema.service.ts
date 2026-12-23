import { Injectable, computed, signal } from '@angular/core';

/** Escolha do utilizador. 'sistema' segue o modo claro/escuro do telemóvel ou do PC. */
export type Tema = 'sistema' | 'claro' | 'escuro';

export const CHAVE_TEMA = 'fmc-tema';
const CLASSE_CLARO = 'fmc-tema-claro';
const CLASSE_ESCURO = 'fmc-tema-escuro';
// Cor da barra do browser/sistema (igual ao --fmc-bar de cada modo).
const COR_BARRA = { claro: '#ffffff', escuro: '#09090b' };

/**
 * Aplica o tema claro/escuro.
 * As cores estão em src/theme/variables.scss; aqui só se põem as classes no <html>.
 * O script inline do index.html faz o mesmo antes do Angular arrancar (evita um "flash" branco).
 */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly media = window.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly sistemaEscuro = signal(this.media?.matches ?? false);

  /** O que o utilizador escolheu. */
  readonly tema = signal<Tema>(lerTemaGuardado());

  /** Se o ecrã está mesmo em modo escuro (já resolvido o 'sistema'). */
  readonly escuro = computed(() => {
    const tema = this.tema();
    return tema === 'escuro' || (tema === 'sistema' && this.sistemaEscuro());
  });

  constructor() {
    this.media?.addEventListener('change', (e) => {
      this.sistemaEscuro.set(e.matches);
      this.aplicar();
    });
    this.aplicar();
  }

  definir(tema: Tema): void {
    this.tema.set(tema);
    try {
      if (tema === 'sistema') localStorage.removeItem(CHAVE_TEMA);
      else localStorage.setItem(CHAVE_TEMA, tema);
    } catch {
      // Sem localStorage (modo privado): a escolha só dura esta sessão.
    }
    this.aplicar();
  }

  private aplicar(): void {
    const html = document.documentElement;
    const tema = this.tema();
    html.classList.toggle(CLASSE_CLARO, tema === 'claro');
    html.classList.toggle(CLASSE_ESCURO, tema === 'escuro');
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', this.escuro() ? COR_BARRA.escuro : COR_BARRA.claro);
  }
}

function lerTemaGuardado(): Tema {
  try {
    const valor = localStorage.getItem(CHAVE_TEMA);
    return valor === 'claro' || valor === 'escuro' ? valor : 'sistema';
  } catch {
    return 'sistema';
  }
}
