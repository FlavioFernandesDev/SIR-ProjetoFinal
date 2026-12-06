import type { Routes } from '@angular/router';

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
