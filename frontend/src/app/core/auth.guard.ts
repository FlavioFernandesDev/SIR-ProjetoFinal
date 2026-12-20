import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';

import { AuthService } from './auth.service';

/**
 * Só deixa entrar com sessão iniciada. Sem sessão vai para o /login e, depois de entrar,
 * volta à página que se queria abrir (?voltar=...).
 */
export const exigirSessao: CanActivateFn = (_rota, estado) => {
  if (inject(AuthService).autenticado()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { voltar: estado.url } });
};

/** Para onde voltar depois de entrar: só caminhos internos da app (nunca outro site). */
export function destinoSeguro(voltar: string | null | undefined): string {
  return voltar && voltar.startsWith('/') && !voltar.startsWith('//') ? voltar : '/tabs/avarias';
}
