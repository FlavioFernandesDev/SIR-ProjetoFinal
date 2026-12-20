import { TestBed } from '@angular/core/testing';

import { NotificacoesService } from '../core/notificacoes.service';

import { CabecalhoComponent } from './cabecalho.component';

describe('CabecalhoComponent', () => {
  function criar() {
    const fixture = TestBed.createComponent(CabecalhoComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('mostra o logo e o botão das notificações', () => {
    const el: HTMLElement = criar().nativeElement;
    expect(el.querySelector('app-marca')?.textContent).toContain('FixMyCampus');
    expect(el.querySelector('.sino')?.getAttribute('aria-label')).toBe('Notificações');
    expect(el.querySelector('.contador')).toBeNull();
  });

  it('mostra quantas notificações há por ler (no máximo "9+")', () => {
    const fixture = criar();
    const notificacoes = TestBed.inject(NotificacoesService);
    for (let i = 0; i < 12; i++) {
      notificacoes.adicionar({ id: String(i), titulo: 't', texto: 'x', data: new Date().toISOString() });
    }
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.contador')?.textContent?.trim()).toBe('9+');
    expect(el.querySelector('.sino')?.getAttribute('aria-label')).toBe('Notificações, 12 por ler');
  });
});
