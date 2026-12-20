import { TestBed } from '@angular/core/testing';

import { NotificacoesService } from './notificacoes.service';

describe('NotificacoesService', () => {
  const nova = (id: string) => ({
    id,
    titulo: 'Estado alterado',
    texto: 'Passou a Em Análise',
    data: new Date().toISOString(),
  });

  it('começa vazio', () => {
    const s = TestBed.inject(NotificacoesService);
    expect(s.lista()).toEqual([]);
    expect(s.naoLidas()).toBe(0);
  });

  it('adiciona por ler, mais recentes primeiro, sem repetir o mesmo id', () => {
    const s = TestBed.inject(NotificacoesService);
    s.adicionar(nova('a'));
    s.adicionar(nova('b'));
    s.adicionar(nova('a'));
    expect(s.lista().map((n) => n.id)).toEqual(['a', 'b']);
    expect(s.naoLidas()).toBe(2);
  });

  it('marca uma ou todas como lidas', () => {
    const s = TestBed.inject(NotificacoesService);
    s.adicionar(nova('a'));
    s.adicionar(nova('b'));
    s.marcarLida('a');
    expect(s.naoLidas()).toBe(1);
    s.marcarTodasLidas();
    expect(s.naoLidas()).toBe(0);
  });
});
