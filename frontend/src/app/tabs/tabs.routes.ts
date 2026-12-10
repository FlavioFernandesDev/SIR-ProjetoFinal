import type { Routes } from '@angular/router';

import { exigirMembro, exigirSessao, exigirTecnico } from '../core/auth.guard';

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
        canActivate: [exigirSessao, exigirMembro],
        loadComponent: () => import('../reportar/reportar.page').then((m) => m.ReportarPage),
      },
      {
        path: 'aprovar',
        canActivate: [exigirSessao, exigirTecnico],
        loadComponent: () => import('../aprovar/aprovar.page').then((m) => m.AprovarPage),
      },
      {
        path: 'definicoes',
        loadComponent: () => import('../definicoes/definicoes.page').then((m) => m.DefinicoesPage),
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
