import { TestBed } from '@angular/core/testing';

import { NotificacoesService } from '../core/notificacoes.service';

import { NotificacoesComponent } from './notificacoes.component';

describe('NotificacoesComponent', () => {
  function criar() {
    const fixture = TestBed.createComponent(NotificacoesComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('sem notificações mostra só o sino, sem contador', () => {
    const el: HTMLElement = criar().nativeElement;
    expect(el.querySelector('.sino')?.getAttribute('aria-label')).toBe('Notificações');
    expect(el.querySelector('.contador')).toBeNull();
  });

  it('mostra quantas notificações há por ler (no máximo "9+")', () => {
    const fixture = criar();
    const notificacoes = TestBed.inject(NotificacoesService);
    for (let i = 0; i < 12; i++) {
      notificacoes.adicionar({
        id: String(i),
        reporte: 'r',
        titulo: 't',
        estado: 'Em Curso',
        lida: false,
        data: new Date().toISOString(),
      });
    }
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.contador')?.textContent?.trim()).toBe('9+');
    expect(el.querySelector('.sino')?.getAttribute('aria-label')).toBe('Notificações, 12 por ler');
  });
});
