import type { Routes } from '@angular/router';

import { exigirMembro, exigirSessao, exigirTecnico } from './core/auth.guard';
import { TIPOS_OPCAO } from './core/modelos';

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
  // As páginas abertas a partir das Definições também ocupam o ecrã todo, sem a barra das tabs.
  {
    path: 'definicoes/meus-reportes',
    canActivate: [exigirSessao, exigirMembro],
    loadComponent: () => import('./definicoes/meus-reportes.page').then((m) => m.MeusReportesPage),
  },
  {
    path: 'definicoes/palavra-passe',
    canActivate: [exigirSessao],
    loadComponent: () => import('./definicoes/palavra-passe.page').then((m) => m.PalavraPassePage),
  },
  {
    path: 'definicoes/guardados',
    canActivate: [exigirSessao, exigirMembro],
    loadComponent: () => import('./definicoes/guardados.page').then((m) => m.GuardadosPage),
  },
  ...TIPOS_OPCAO.map((tipo) => ({
    path: `definicoes/${tipo}`,
    canActivate: [exigirSessao, exigirTecnico],
    data: { tipo },
    loadComponent: () => import('./definicoes/campus.page').then((m) => m.CampusPage),
  })),
  {
    path: '',
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
];
