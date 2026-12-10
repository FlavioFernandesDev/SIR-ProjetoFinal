import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';

import { authInterceptor } from './auth.interceptor';
import { AuthService, CHAVE_SESSAO, type Sessao } from './auth.service';

describe('AuthService e authInterceptor', () => {
  const sessao: Sessao = { token: 'abc', utilizador: { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' } };
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('entrar guarda a sessão (também no localStorage)', async () => {
    const auth = TestBed.inject(AuthService);
    const pedido = auth.entrar('ana@ipvc.pt', 'segredo123');
    const req = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.body).toEqual({ email: 'ana@ipvc.pt', password: 'segredo123' });
    req.flush(sessao);
    await pedido;
    expect(auth.autenticado()).toBe(true);
    expect(auth.utilizador()?.nome).toBe('Ana');
    expect(JSON.parse(localStorage.getItem(CHAVE_SESSAO)!).token).toBe('abc');
  });

  it('lê a sessão guardada ao arrancar e sair apaga-a', () => {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    const auth = TestBed.inject(AuthService);
    expect(auth.token()).toBe('abc');
    auth.sair();
    expect(auth.autenticado()).toBe(false);
    expect(localStorage.getItem(CHAVE_SESSAO)).toBeNull();
  });

  it('o interceptor junta o token só aos pedidos à nossa API', () => {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    const cliente = TestBed.inject(HttpClient);
    void firstValueFrom(cliente.get(`${environment.apiUrl}/reportes`));
    void firstValueFrom(cliente.get('https://outro-site.pt/x'));
    expect(http.expectOne(`${environment.apiUrl}/reportes`).request.headers.get('Authorization')).toBe('Bearer abc');
    expect(http.expectOne('https://outro-site.pt/x').request.headers.has('Authorization')).toBe(false);
  });

  it('um 401 com token termina a sessão', async () => {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    const auth = TestBed.inject(AuthService);
    const pedido = firstValueFrom(TestBed.inject(HttpClient).get(`${environment.apiUrl}/auth/me`)).catch(() => null);
    http
      .expectOne(`${environment.apiUrl}/auth/me`)
      .flush({ erro: 'Sessão inválida' }, { status: 401, statusText: 'x' });
    await pedido;
    expect(auth.autenticado()).toBe(false);
  });
});
