import { Injectable, signal } from '@angular/core';

/** A partir desta largura usa-se a navegação de desktop. É a mesma dos @media (min-width: 992px) dos estilos. */
const DESKTOP = '(min-width: 992px)';

/** Diz se o ecrã é largo (barra no topo) ou de telemóvel (tabs em baixo); muda ao redimensionar a janela. */
@Injectable({ providedIn: 'root' })
export class EcraService {
  private readonly media = window.matchMedia?.(DESKTOP);
  readonly desktop = signal(this.media?.matches ?? false);

  constructor() {
    this.media?.addEventListener('change', (e) => this.desktop.set(e.matches));
  }
}
