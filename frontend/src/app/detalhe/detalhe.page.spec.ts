import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { NavController, ToastController } from '@ionic/angular';

import { reporteFalso } from '../../testing/reportes-falsos';
import { CHAVE_SESSAO } from '../core/auth.service';
import type { Reporte, ReporteDetalhe } from '../core/modelos';
import { NotificacoesService, type Notificacao } from '../core/notificacoes.service';

import { DetalhePage } from './detalhe.page';

describe('DetalhePage', () => {
  let fixture: ComponentFixture<DetalhePage>;
  let http: HttpTestingController;
  const toast = vi.fn();
  const notificacoes = signal<Notificacao[]>([]);

  const el = (): HTMLElement => fixture.nativeElement;
  const botao = (): HTMLElement | null => el().querySelector('.votar ion-button');

  function criar(comSessao: boolean, doCartao?: Reporte): void {
    if (comSessao) {
      const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' };
      localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    }
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: NotificacoesService, useValue: { lista: notificacoes } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } } },
        {
          provide: ToastController,
          useValue: { create: (o: { message: string }) => ({ present: () => toast(o.message) }) },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    if (doCartao) {
      const navegacao = { extras: { state: { reporte: doCartao } } };
      vi.spyOn(TestBed.inject(Router), 'currentNavigation').mockReturnValue(navegacao as never);
    }
    fixture = TestBed.createComponent(DetalhePage);
    fixture.detectChanges();
    TestBed.tick();
  }

  const pedido = () => http.expectOne((p) => p.method === 'GET' && p.url.endsWith('/reportes/7'));

  async function estabilizar(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function responder(dados: Partial<ReporteDetalhe> = {}): Promise<void> {
    const historico = [{ estado: 'Pendente' as const, data: '2026-12-01T10:00:00Z', nota: 'Reporte criado' }];
    pedido().flush({ reporte: { ...reporteFalso({ id: '7' }), historico, ...dados } });
    await estabilizar();
  }

  beforeEach(() => {
    localStorage.clear();
    toast.mockClear();
    notificacoes.set([]);
  });
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('volta a pedir os dados quando chega uma mudança de estado desta avaria', async () => {
    criar(false);
    await responder();
    const nova = { id: 'n1', reporte: '8', titulo: 't', estado: 'Em Curso' as const, data: '', lida: false };
    notificacoes.set([nova]); // de outra avaria
    TestBed.tick();
    http.expectNone((p) => p.url.endsWith('/reportes/7'));
    notificacoes.set([{ ...nova, id: 'n2', reporte: '7' }, nova]);
    TestBed.tick();
    await responder({ estado: 'Em Curso' });
    expect(el().querySelector('.etiquetas .fmc-badge')?.textContent).toContain('Em Curso');
  });

  it('mostra todos os dados e o histórico', async () => {
    criar(false);
    await responder({
      estado: 'Em Curso',
      historico: [
        { estado: 'Pendente', data: '2026-12-01T10:00:00Z', nota: 'Reporte criado' },
        { estado: 'Em Curso', data: '2026-12-02T10:00:00Z', nota: 'Cabo encomendado', por: 'João' },
      ],
    });
    const estados = [...el().querySelectorAll('.historico .fmc-badge')].map((e) => e.textContent?.trim());
    expect(estados).toEqual(['Em Curso', 'Pendente']); // o mais recente primeiro
    const texto = el().textContent;
    for (const esperado of [
      'Projetor sem cabo HDMI',
      'O cabo HDMI da sala desapareceu.',
      'Bloco B, Piso 1, B.1.4',
      '3 pessoas afetadas',
      'Reporte criado',
      'Cabo encomendado',
      'por João',
    ]) {
      expect(texto).toContain(esperado);
    }
  });

  it('sem sessão, votar abre o login e volta a esta avaria', async () => {
    criar(false);
    const navegar = vi.spyOn(TestBed.inject(NavController), 'navigateForward').mockResolvedValue(true);
    await responder();
    botao()!.click();
    expect(navegar).toHaveBeenCalledWith('/login', { queryParams: { voltar: '/avarias/7', origem: '/avarias/7' } });
  });

  it('com sessão vota e, ao tocar outra vez, retira o voto', async () => {
    criar(true);
    await responder({ jaVotei: false });
    expect(botao()!.textContent).toContain('Também me afeta');
    botao()!.click();
    http.expectOne((p) => p.url.endsWith('/reportes/7/votos')).flush({ totalVotos: 4, jaVotei: true });
    await estabilizar();
    expect(el().textContent).toContain('4 pessoas afetadas');
    expect(botao()!.textContent).toContain('Retirar voto');
    expect(toast).toHaveBeenCalledTimes(1);

    botao()!.click();
    http.expectOne((p) => p.url.endsWith('/reportes/7/votos')).flush({ totalVotos: 3, jaVotei: false });
    await estabilizar();
    expect(el().textContent).toContain('3 pessoas afetadas');
    expect(botao()!.textContent).toContain('Também me afeta');
  });

  it('no próprio reporte não há botão de votar, só o número de votos', async () => {
    criar(true);
    await responder({ jaVotei: true, meu: true });
    expect(botao()).toBeNull();
    expect(el().querySelector('.votar .votos')?.textContent).toContain('3 pessoas afetadas');
  });

  it('se a API recusar o voto explica porquê', async () => {
    criar(true);
    await responder({ jaVotei: true });
    botao()!.click();
    http
      .expectOne((p) => p.url.endsWith('/votos'))
      .flush(
        { erro: 'O autor já conta como afetado e não pode votar no próprio reporte' },
        { status: 403, statusText: 'x' },
      );
    await estabilizar();
    expect(toast).toHaveBeenCalledWith('Já contas como afetado e não podes votar no teu próprio reporte.');
  });

  it('uma avaria resolvida não tem botão de votar', async () => {
    criar(true);
    await responder({ estado: 'Resolvido' });
    expect(botao()).toBeNull();
    expect(el().querySelector('.resolvido')?.textContent).toContain('já foi resolvida');
    expect(el().querySelector('.votar .votos')?.textContent).toContain('3 pessoas afetadas');
  });

  it('abre logo com os dados do cartão e o histórico chega depois', async () => {
    criar(false, reporteFalso({ id: '7', titulo: 'Porta partida' }));
    expect(el().querySelector('h1')?.textContent).toBe('Porta partida');
    expect(botao()).not.toBeNull();
    expect(el().textContent).not.toContain('Histórico');
    await responder({ titulo: 'Porta partida' });
    expect(el().textContent).toContain('Histórico');
  });

  it('se a avaria não existir diz isso', async () => {
    criar(false);
    pedido().flush({ erro: 'Reporte não encontrado' }, { status: 404, statusText: 'x' });
    await estabilizar();
    expect(el().textContent).toContain('Reporte não encontrado');
    expect(botao()).toBeNull();
  });
});
