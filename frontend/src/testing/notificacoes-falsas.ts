import { signal } from '@angular/core';

import { NotificacoesService, type Notificacao } from '../app/core/notificacoes.service';

/** Para testar páginas com o cabeçalho e sessão iniciada: sem pedidos nem ligação em tempo real. */
export const semNotificacoes = {
  provide: NotificacoesService,
  useValue: { lista: signal<Notificacao[]>([]), naoLidas: signal(0) },
};
