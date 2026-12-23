import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService, CHAVE_SESSAO } from '../core/auth.service';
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

  it('agrupa as definições em Interface e Conta', () => {
    const grupos = [...fixture.nativeElement.querySelectorAll('ion-list-header')].map((titulo: HTMLElement) => [
      titulo.textContent,
      fixture.nativeElement.querySelectorAll(`ion-list[aria-labelledby="${titulo.id}"] ion-item`).length,
    ]);
    expect(grupos).toEqual([
      ['Interface', 2],
      ['Conta', 2],
    ]);
  });

  it('tem uma linha por definição', () => {
    const itens: HTMLElement[] = [...fixture.nativeElement.querySelectorAll('ion-list ion-item')];
    expect(itens).toHaveLength(4);
    expect(itens[0].querySelector<HTMLIonSelectElement>('ion-select')?.label).toBe('Tema');
    expect(itens[1].querySelector<HTMLIonSelectElement>('ion-select')?.label).toBe('Idioma');
    expect(itens[2].textContent).toContain('Meus reportes');
    expect(itens[3].textContent).toContain('Guardados');
  });

  it('só com sessão mostra Terminar sessão, numa lista à parte, que termina a sessão', () => {
    expect(fixture.nativeElement.querySelector('.sessao')).toBeNull();

    const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(DefinicoesPage);
    fixture.detectChanges();
    const botao: HTMLElement = fixture.nativeElement.querySelector('ion-list.sessao ion-item');
    expect(botao.textContent).toContain('Terminar sessão');
    expect(fixture.nativeElement.textContent).toContain('Mudar palavra-passe');

    botao.click();
    fixture.detectChanges();
    expect(TestBed.inject(AuthService).autenticado()).toBe(false);
    expect(localStorage.getItem(CHAVE_SESSAO)).toBeNull();
    expect(fixture.nativeElement.querySelector('.sessao')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Mudar palavra-passe');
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

  it('os técnicos podem mudar as categorias, os blocos, os pisos e as salas', () => {
    expect(fixture.nativeElement.querySelector('#definicoes-campus')).toBeNull();
    const utilizador = { id: '1', nome: 'João', email: 'joao@ipvc.pt', perfil: 'tecnico' };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(DefinicoesPage);
    fixture.detectChanges();
    const linhas = [
      ...fixture.nativeElement.querySelectorAll('ion-list[aria-labelledby="definicoes-campus"] ion-item'),
    ];
    expect(linhas.map((l: HTMLElement) => l.textContent?.trim())).toEqual(['Categorias', 'Blocos', 'Pisos', 'Salas']);
  });
});
