import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { TemaService } from '../core/tema.service';

import { DefinicoesPage } from './definicoes.page';

describe('DefinicoesPage', () => {
  let fixture: ComponentFixture<DefinicoesPage>;

  beforeEach(() => {
    localStorage.clear();
    fixture = TestBed.createComponent(DefinicoesPage);
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(TemaService).definir('sistema'));

  it('mostra o título Definições', () => {
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Definições');
  });

  it('escolher uma opção muda o tema da app', () => {
    const segment: HTMLElement = fixture.nativeElement.querySelector('ion-segment');
    segment.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 'escuro' } }));
    expect(TestBed.inject(TemaService).tema()).toBe('escuro');
  });
});
