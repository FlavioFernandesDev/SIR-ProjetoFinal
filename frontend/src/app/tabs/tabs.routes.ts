import type { Routes } from '@angular/router';

import { exigirSessao } from '../core/auth.guard';

import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'avarias',
        loadComponent: () => import('../avarias/avarias.page').then((m) => m.AvariasPage),
      },
      {
        path: 'reportar',
        // Para reportar é preciso conta: sem sessão vai para o /login e volta aqui depois de entrar.
        canActivate: [exigirSessao],
        loadComponent: () => import('../reportar/reportar.page').then((m) => m.ReportarPage),
      },
      {
        path: 'guardado',
        loadComponent: () => import('../guardado/guardado.page').then((m) => m.GuardadoPage),
      },
      {
        path: '',
        redirectTo: '/tabs/avarias',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/avarias',
    pathMatch: 'full',
  },
];
