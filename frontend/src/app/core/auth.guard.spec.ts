import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter, type ActivatedRouteSnapshot, type RouterStateSnapshot } from '@angular/router';

import { destinoSeguro, exigirSessao } from './auth.guard';
import { CHAVE_SESSAO } from './auth.service';

describe('exigirSessao', () => {
  const correr = (url: string) =>
    TestBed.runInInjectionContext(() => exigirSessao({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
  });

  it('sem sessão manda para o /login com o caminho para voltar e a página onde se estava', () => {
    vi.spyOn(TestBed.inject(Router), 'url', 'get').mockReturnValue('/tabs/definicoes');
    const resultado = correr('/tabs/reportar') as UrlTree;
    expect(resultado).toBeInstanceOf(UrlTree);
    expect(resultado.queryParams).toEqual({ voltar: '/tabs/reportar', origem: '/tabs/definicoes' });
    expect(TestBed.inject(Router).serializeUrl(resultado)).toMatch(/^\/login\?/);
  });

  it('se já se estava no login não o guarda como página de origem', () => {
    vi.spyOn(TestBed.inject(Router), 'url', 'get').mockReturnValue('/login?voltar=%2Ftabs%2Freportar');
    const resultado = correr('/tabs/reportar') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/login?voltar=%2Ftabs%2Freportar');
  });

  it('com sessão deixa entrar', () => {
    localStorage.setItem(
      CHAVE_SESSAO,
      JSON.stringify({ token: 't', utilizador: { id: '1', nome: 'Ana', email: 'a@ipvc.pt', perfil: 'membro' } }),
    );
    expect(correr('/tabs/reportar')).toBe(true);
  });

  it('destinoSeguro só aceita caminhos dentro da app', () => {
    expect(destinoSeguro('/tabs/reportar')).toBe('/tabs/reportar');
    expect(destinoSeguro('https://outro-site.pt')).toBe('/tabs/avarias');
    expect(destinoSeguro('//outro-site.pt')).toBe('/tabs/avarias');
    expect(destinoSeguro(null)).toBe('/tabs/avarias');
  });
});
