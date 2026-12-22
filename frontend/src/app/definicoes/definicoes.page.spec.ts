import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { IdiomaService } from '../core/idioma.service';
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

  afterEach(() => {
    TestBed.inject(TemaService).definir('sistema');
    TestBed.inject(IdiomaService).definir('pt');
    localStorage.clear();
  });

  it('mostra o título Definições', () => {
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Definições');
  });

  it('tem uma linha por definição', () => {
    const itens: HTMLElement[] = [...fixture.nativeElement.querySelectorAll('ion-list ion-item')];
    expect(itens).toHaveLength(4);
    expect(itens[0].querySelector<HTMLIonSelectElement>('ion-select')?.label).toBe('Tema');
    expect(itens[1].querySelector<HTMLIonSelectElement>('ion-select')?.label).toBe('Idioma');
    expect(itens[2].textContent).toContain('Meus reportes');
    expect(itens[3].textContent).toContain('Guardados');
  });

  it('escolher um idioma traduz logo a página', () => {
    const select: HTMLElement = fixture.nativeElement.querySelectorAll('ion-select')[1];
    select.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 'fr' } }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Paramètres');
    select.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 'en' } }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Settings');
  });

  it('escolher uma opção muda o tema da app', () => {
    const select: HTMLElement = fixture.nativeElement.querySelector('ion-select');
    select.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 'escuro' } }));
    expect(TestBed.inject(TemaService).tema()).toBe('escuro');
  });
});
