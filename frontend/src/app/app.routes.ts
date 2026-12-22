import type { Routes } from '@angular/router';

import { exigirSessao } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'avarias/:id',
    loadComponent: () => import('./detalhe/detalhe.page').then((m) => m.DetalhePage),
  },
  {
    // Fora das tabs, como o login: abre por cima e a seta volta à tab onde se estava.
    path: 'perfil',
    canActivate: [exigirSessao],
    loadComponent: () => import('./perfil/perfil.page').then((m) => m.PerfilPage),
  },
  {
    path: '',
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
];
