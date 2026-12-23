import { inject } from '@angular/core';
import { NavigationStart, Router, type CanActivateFn } from '@angular/router';
import { NavController } from '@ionic/angular';
import { filter, take } from 'rxjs';

import { AuthService } from './auth.service';

/**
 * Só deixa entrar com sessão iniciada. Sem sessão vai para o /login e, depois de entrar,
 * volta à página que se queria abrir (?voltar=...). A seta do login volta à página onde se estava (?origem=...).
 */
export const exigirSessao: CanActivateFn = (_rota, estado) => {
  if (inject(AuthService).autenticado()) return true;

  // Abre o login por cima das tabs ('forward'), que ficam vivas: com 'root' eram destruídas e, ao voltar,
  // recarregavam a meio da transição.
  // Não chega chamar setDirection aqui: o redirecionamento cancela esta navegação e o NavController
  // repõe a direção ao cancelar. Por isso marca-se no início da navegação seguinte (a do /login).
  const nav = inject(NavController);
  const router = inject(Router);
  // Página onde se estava. Se já era o login não conta, senão a seta voltava ao próprio login.
  const origem = router.url.startsWith('/login') ? undefined : router.url;
  router.events
    .pipe(
      filter((evento) => evento instanceof NavigationStart),
      take(1),
    )
    .subscribe(() => nav.setDirection('forward'));

  return router.createUrlTree(['/login'], { queryParams: { voltar: estado.url, origem } });
};

/** Páginas dos técnicos: os outros vão para as avarias. Usar depois do exigirSessao. */
export const exigirTecnico: CanActivateFn = () =>
  inject(AuthService).tecnico() || inject(Router).createUrlTree(['/tabs/avarias']);

/** Os técnicos não criam nem guardam reportes: em vez disso veem os que estão por aprovar. Usar depois do exigirSessao. */
export const exigirMembro: CanActivateFn = () =>
  !inject(AuthService).tecnico() || inject(Router).createUrlTree(['/tabs/aprovar']);

/** Para onde voltar depois de entrar: só caminhos internos da app (nunca outro site). */
export function destinoSeguro(voltar: string | null | undefined): string {
  return voltar && voltar.startsWith('/') && !voltar.startsWith('//') ? voltar : '/tabs/avarias';
}
