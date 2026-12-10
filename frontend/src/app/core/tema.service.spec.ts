import { TestBed } from '@angular/core/testing';

import { CHAVE_TEMA, TemaService } from './tema.service';

describe('TemaService', () => {
  const html = document.documentElement;
  let meta: HTMLMetaElement;

  beforeEach(() => {
    localStorage.clear();
    html.className = '';
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
    TestBed.resetTestingModule();
  });

  afterEach(() => meta.remove());

  it('segue o sistema por omissão e não força nenhuma classe', () => {
    const tema = TestBed.inject(TemaService);
    expect(tema.tema()).toBe('sistema');
    expect(tema.escuro()).toBe(false); // o matchMedia falso do test-setup diz "claro"
    expect(html.classList.contains('fmc-tema-claro')).toBe(false);
    expect(html.classList.contains('fmc-tema-escuro')).toBe(false);
  });

  it('escolher "escuro" põe a classe, guarda a escolha e muda a cor da barra', () => {
    const tema = TestBed.inject(TemaService);
    tema.definir('escuro');
    expect(tema.escuro()).toBe(true);
    expect(html.classList.contains('fmc-tema-escuro')).toBe(true);
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('escuro');
    expect(meta.getAttribute('content')).toBe('#09090b');
  });

  it('voltar a "sistema" apaga a escolha guardada', () => {
    const tema = TestBed.inject(TemaService);
    tema.definir('claro');
    expect(html.classList.contains('fmc-tema-claro')).toBe(true);
    tema.definir('sistema');
    expect(localStorage.getItem(CHAVE_TEMA)).toBeNull();
    expect(html.classList.contains('fmc-tema-claro')).toBe(false);
  });

  it('lê a escolha guardada ao arrancar', () => {
    localStorage.setItem(CHAVE_TEMA, 'escuro');
    const tema = TestBed.inject(TemaService);
    expect(tema.tema()).toBe('escuro');
    expect(html.classList.contains('fmc-tema-escuro')).toBe(true);
  });
});
