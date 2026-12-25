import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';

import { AuthService, CHAVE_SESSAO } from './auth.service';
import { LIGAR_TEMPO_REAL, NotificacoesService, type Notificacao } from './notificacoes.service';

describe('NotificacoesService', () => {
  const nova = (id: string, minuto = 0, lida = false): Notificacao => ({
    id,
    reporte: 'r1',
    titulo: 'Projetor sem HDMI',
    estado: 'Em Curso',
    data: new Date(Date.UTC(2026, 11, 23, 10, minuto)).toISOString(),
    lida,
  });

  let ouvintes: Record<string, (dados?: unknown) => void>;
  let http: HttpTestingController;
  const desligar = vi.fn();
  const ligar = vi.fn(() => ({
    on: (evento: string, fn: (dados?: unknown) => void) => {
      ouvintes[evento] = fn;
    },
    disconnect: desligar,
  }));

  function criar(comSessao = true) {
    if (comSessao) {
      const utilizador = { id: 'u1', nome: 'Ana', email: 'ana@exemplo.pt', perfil: 'membro' };
      localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't1', utilizador }));
    }
    ouvintes = {};
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: LIGAR_TEMPO_REAL, useValue: ligar }],
    });
    http = TestBed.inject(HttpTestingController);
    const s = TestBed.inject(NotificacoesService);
    TestBed.tick();
    return s;
  }

  async function responder(notificacoes: Notificacao[]) {
    http.expectOne(`${environment.apiUrl}/notificacoes`).flush({ notificacoes });
    await Promise.resolve();
  }

  const ids = (s: NotificacoesService) => s.lista().map((n) => n.id);

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('sem sessão começa vazio e não pede nada', () => {
    const s = criar(false);
    expect(s.lista()).toEqual([]);
    expect(ligar).not.toHaveBeenCalled();
  });

  it('carrega as guardadas e junta as que chegam em tempo real, sem repetir', async () => {
    const s = criar();
    expect(ligar).toHaveBeenCalledWith('t1');
    await responder([nova('b', 2), nova('a', 1, true)]);
    ouvintes['notificacao'](nova('c', 3));
    ouvintes['notificacao'](nova('b', 2));
    expect(ids(s)).toEqual(['c', 'b', 'a']);
    expect(s.naoLidas()).toBe(2);
  });

  it('ao voltar a ligar pede as que perdeu', async () => {
    const s = criar();
    await responder([]);
    ouvintes['connect']();
    await responder([nova('a')]);
    expect(ids(s)).toEqual(['a']);
  });

  it('marca uma ou todas como lidas, também na API', async () => {
    const s = criar();
    await responder([nova('b', 2), nova('a', 1)]);
    s.marcarLida('a');
    expect(s.naoLidas()).toBe(1);
    http.expectOne({ method: 'PATCH', url: `${environment.apiUrl}/notificacoes/a/lida` }).flush({});
    s.marcarTodasLidas();
    expect(s.naoLidas()).toBe(0);
    http.expectOne({ method: 'PATCH', url: `${environment.apiUrl}/notificacoes/lidas` }).flush(null);
  });

  it('ao sair desliga e esvazia a lista', async () => {
    const s = criar();
    await responder([nova('a')]);
    TestBed.inject(AuthService).sair();
    TestBed.tick();
    expect(desligar).toHaveBeenCalled();
    expect(s.lista()).toEqual([]);
  });
});
