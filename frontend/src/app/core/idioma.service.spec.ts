import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { en } from '../i18n/en';
import { fr } from '../i18n/fr';
import { pt } from '../i18n/pt';
import { mensagemDeErro } from '../shared/erros';

import { CHAVE_IDIOMA, IdiomaService } from './idioma.service';

/** Todas as chaves com os valores {{...}} que cada texto usa. */
function valores(textos: object, prefixo = ''): string[] {
  return Object.entries(textos).flatMap(([chave, valor]) =>
    typeof valor === 'string'
      ? [`${prefixo}${chave} ${(valor.match(/{{\w+}}/g) ?? []).sort().join()}`]
      : valores(valor, `${prefixo}${chave}.`),
  );
}

describe('IdiomaService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    TestBed.inject(IdiomaService).definir('pt');
    localStorage.clear();
  });

  it('começa em português', () => {
    const idioma = TestBed.inject(IdiomaService);
    expect(idioma.idioma()).toBe('pt');
    expect(idioma.t('comum.entrar')).toBe('Entrar');
    expect(document.documentElement.lang).toBe('pt');
  });

  it('trocar de idioma traduz, guarda a escolha e muda o lang da página', () => {
    const idioma = TestBed.inject(IdiomaService);
    idioma.definir('fr');
    expect(idioma.t('comum.entrar')).toBe('Se connecter');
    expect(localStorage.getItem(CHAVE_IDIOMA)).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('lê a escolha guardada ao arrancar e ignora valores desconhecidos', () => {
    localStorage.setItem(CHAVE_IDIOMA, 'en');
    expect(TestBed.inject(IdiomaService).idioma()).toBe('en');
    TestBed.resetTestingModule();
    localStorage.setItem(CHAVE_IDIOMA, 'xx');
    expect(TestBed.inject(IdiomaService).idioma()).toBe('pt');
  });

  it('plurais e listas seguem o idioma', () => {
    const idioma = TestBed.inject(IdiomaService);
    expect(idioma.plural('afetados', 1)).toBe('1 pessoa afetada');
    expect(idioma.lista(['a', 'b', 'c'])).toBe('a, b e c');
    idioma.definir('en');
    expect(idioma.plural('afetados', 2)).toBe('2 people affected');
    expect(idioma.lista(['a', 'b', 'c'])).toBe('a, b and c');
  });

  it('os três idiomas usam os mesmos valores em cada texto', () => {
    expect(valores(en)).toEqual(valores(pt));
    expect(valores(fr)).toEqual(valores(pt));
  });

  it('traduz os erros conhecidos da API e deixa os outros como vêm', () => {
    const idioma = TestBed.inject(IdiomaService);
    idioma.definir('en');
    const erro = (texto: string) => new HttpErrorResponse({ status: 400, error: { erro: texto } });
    expect(mensagemDeErro(erro('Já existe uma conta com este email'), idioma.t)).toBe(
      'An account with this email already exists.',
    );
    expect(mensagemDeErro(erro('Outro erro'), idioma.t)).toBe('Outro erro');
  });
});
