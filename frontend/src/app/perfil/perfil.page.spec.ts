import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService, CHAVE_SESSAO } from '../core/auth.service';

import { PerfilPage } from './perfil.page';

describe('PerfilPage', () => {
  const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' };
  let fixture: ComponentFixture<PerfilPage>;
  let http: HttpTestingController;

  const el = (): HTMLElement => fixture.nativeElement;

  function pedido() {
    TestBed.tick();
    return http.expectOne((p) => p.url.endsWith('/auth/me'));
  }

  beforeEach(() => {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PerfilPage);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('mostra logo o nome e o email e depois os números e a data da conta', async () => {
    expect(el().querySelector('h1')?.textContent).toBe('Olá, Ana');
    expect(el().textContent).toContain('ana@ipvc.pt');
    expect(el().querySelectorAll('ion-skeleton-text')).toHaveLength(3);

    pedido().flush({
      utilizador: { ...utilizador, createdAt: '2026-10-05T12:00:00Z' },
      estatisticas: { reportadas: 3, votadas: 0 },
    });
    await fixture.whenStable();
    fixture.detectChanges();
    const valores = [...el().querySelectorAll('ion-note')].map((n) => n.textContent);
    expect(valores).toEqual(['3', '0', '5 de outubro de 2026']);
  });

  it('se a API falhar mostra o erro sem esconder o nome', async () => {
    pedido().flush({ erro: 'x' }, { status: 500, statusText: 'x' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el().textContent).toContain('Não foi possível carregar o teu perfil');
    expect(el().querySelector('h1')?.textContent).toBe('Olá, Ana');
  });

  it('se a sessão acabar esconde os dados', () => {
    pedido();
    TestBed.inject(AuthService).sair();
    TestBed.tick();
    fixture.detectChanges();
    expect(el().textContent).toContain('A tua sessão terminou');
    expect(el().textContent).not.toContain('ana@ipvc.pt');
  });
});
