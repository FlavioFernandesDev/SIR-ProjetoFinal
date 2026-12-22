import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { TemaService } from '../core/tema.service';

import { DefinicoesPage } from './definicoes.page';

describe('DefinicoesPage', () => {
  let fixture: ComponentFixture<DefinicoesPage>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(DefinicoesPage);
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(TemaService).definir('sistema'));

  it('mostra o título Definições', () => {
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Definições');
  });

  it('tem uma linha por definição', () => {
    const itens: HTMLElement[] = [...fixture.nativeElement.querySelectorAll('ion-list ion-item')];
    expect(itens).toHaveLength(3);
    expect(itens[0].querySelector('ion-select')?.getAttribute('label')).toBe('Tema');
    expect(itens[1].textContent).toContain('Meus reportes');
    expect(itens[2].textContent).toContain('Guardados');
  });

  it('escolher uma opção muda o tema da app', () => {
    const select: HTMLElement = fixture.nativeElement.querySelector('ion-select');
    select.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 'escuro' } }));
    expect(TestBed.inject(TemaService).tema()).toBe('escuro');
  });
});
