import { inject } from '@angular/core';
import { NavigationStart, Router, type CanActivateFn } from '@angular/router';
import { NavController } from '@ionic/angular';
import { filter, take } from 'rxjs';

import { AuthService } from './auth.service';

/**
 * Só deixa entrar com sessão iniciada. Sem sessão vai para o /login e, depois de entrar,
 * volta à página que se queria abrir (?voltar=...).
 */
export const exigirSessao: CanActivateFn = (_rota, estado) => {
  if (inject(AuthService).autenticado()) return true;

  // Abre o login sem animação: a animação do Ionic mostrava o login transparente por cima das avarias.
  // Não chega chamar setDirection aqui: o redirecionamento cancela esta navegação e o NavController
  // repõe a animação ao cancelar. Por isso marca-se no início da navegação seguinte (a do /login).
  const nav = inject(NavController);
  const router = inject(Router);
  router.events
    .pipe(
      filter((evento) => evento instanceof NavigationStart),
      take(1),
    )
    .subscribe(() => nav.setDirection('root', false));

  return router.createUrlTree(['/login'], { queryParams: { voltar: estado.url } });
};

/** Para onde voltar depois de entrar: só caminhos internos da app (nunca outro site). */
export function destinoSeguro(voltar: string | null | undefined): string {
  return voltar && voltar.startsWith('/') && !voltar.startsWith('//') ? voltar : '/tabs/avarias';
}
