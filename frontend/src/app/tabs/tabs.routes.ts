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
        path: 'definicoes',
        loadComponent: () => import('../definicoes/definicoes.page').then((m) => m.DefinicoesPage),
      },
      {
        path: 'definicoes/meus-reportes',
        canActivate: [exigirSessao],
        loadComponent: () => import('../definicoes/meus-reportes.page').then((m) => m.MeusReportesPage),
      },
      {
        path: 'definicoes/palavra-passe',
        canActivate: [exigirSessao],
        loadComponent: () => import('../definicoes/palavra-passe.page').then((m) => m.PalavraPassePage),
      },
      {
        path: 'definicoes/guardados',
        loadComponent: () => import('../definicoes/guardados.page').then((m) => m.GuardadosPage),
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
