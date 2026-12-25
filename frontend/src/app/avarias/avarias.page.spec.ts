import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActionSheetController, AlertController, ToastController } from '@ionic/angular';

import { semNotificacoes } from '../../testing/notificacoes-falsas';
import { reporteFalso } from '../../testing/reportes-falsos';
import { AuthService, CHAVE_SESSAO } from '../core/auth.service';
import type { Reporte } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';

import { AvariasPage } from './avarias.page';

describe('AvariasPage', () => {
  let fixture: ComponentFixture<AvariasPage>;
  let http: HttpTestingController;
  let url: string;

  const reportes: Reporte[] = [
    reporteFalso({ id: '1', titulo: 'Ar condicionado não arrefece', categoria: 'Ar condicionado', totalVotos: 30 }),
    reporteFalso({ id: '2', titulo: 'Projetor sem cabo HDMI', categoria: 'Projetor', totalVotos: 20 }),
    reporteFalso({
      id: '3',
      titulo: 'Wi-Fi lento',
      categoria: 'Wi-Fi',
      local: { bloco: 'A', piso: 0, sala: 'Biblioteca' },
    }),
  ];

  const el = (): HTMLElement => fixture.nativeElement;
  const titulos = () => [...el().querySelectorAll('app-reporte-card .titulo')].map((t) => t.textContent?.trim());

  async function estabilizar(): Promise<void> {
    TestBed.tick();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Responde ao pedido pendente à API e devolve-o para se ver os parâmetros. */
  async function responder(lista: Reporte[]) {
    // Só se correm os effects: o whenStable() ficaria à espera do próprio pedido.
    TestBed.tick();
    const pedido = http.expectOne((p) => p.url === url);
    pedido.flush({ total: lista.length, pagina: 1, limite: 100, reportes: lista });
    await estabilizar();
    return pedido.request;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), semNotificacoes],
    });
    http = TestBed.inject(HttpTestingController);
    url = TestBed.inject(ReportesService).url;
    fixture = TestBed.createComponent(AvariasPage);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('ao entrar volta a pedir a lista (o "já votei" depende da sessão) sem esconder a atual', async () => {
    localStorage.clear();
    await responder(reportes);
    const entrar = TestBed.inject(AuthService).entrar('ana@ipvc.pt', 'segredo123');
    http
      .expectOne((p) => p.url.endsWith('/auth/login'))
      .flush({ token: 't', utilizador: { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' } });
    await entrar;
    TestBed.tick();
    fixture.detectChanges();
    expect(titulos()).toHaveLength(3);
    await responder([reportes[0]]);
    expect(titulos()).toHaveLength(1);
    localStorage.clear();
  });

  it('o técnico seleciona várias avarias e muda as que podem mudar; as que falham ficam selecionadas', async () => {
    await responder([]);
    TestBed.resetTestingModule();
    const utilizador = { id: '9', nome: 'João', email: 'joao@ipvc.pt', perfil: 'tecnico' };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    let botoes: { text: string; data?: unknown }[] = [];
    const toast = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        semNotificacoes,
        {
          provide: ActionSheetController,
          useValue: {
            create: (o: { buttons: typeof botoes }) => {
              botoes = o.buttons;
              return { present: () => undefined, onDidDismiss: async () => ({ data: botoes[0].data }) };
            },
          },
        },
        {
          provide: AlertController,
          useValue: {
            create: () => ({
              present: () => undefined,
              onDidDismiss: async () => ({ role: 'confirm', data: { values: { nota: '' } } }),
            }),
          },
        },
        {
          provide: ToastController,
          useValue: { create: (o: { message: string }) => ({ present: () => toast(o.message) }) },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AvariasPage);
    fixture.detectChanges();
    const daFila = (p: { params: { get(n: string): string | null } }) => p.params.get('estado') === 'Em Revisão';
    const daLista = (lista: Reporte[]) => {
      TestBed.tick();
      http.match(daFila).forEach((p) => p.flush({ total: 0, pagina: 1, limite: 100, reportes: [] }));
      http
        .expectOne((p) => p.method === 'GET' && !daFila(p))
        .flush({ total: lista.length, pagina: 1, limite: 100, reportes: lista });
      return estabilizar();
    };
    const lista = [
      reporteFalso({ id: '1' }),
      reporteFalso({ id: '2' }),
      reporteFalso({ id: '3', estado: 'Em Curso' }),
      reporteFalso({ id: '4', estado: 'Resolvido' }),
    ];
    await daLista(lista);

    const varias = () => el().querySelector<HTMLElement>('.varias')!;
    expect(el().querySelector('app-reporte-card ion-checkbox')).toBeNull();
    varias().click();
    await estabilizar();
    expect(varias().getAttribute('aria-pressed')).toBe('true');
    const caixas = el().querySelectorAll('app-reporte-card ion-checkbox');
    expect(caixas).toHaveLength(3); // a resolvida não se seleciona
    expect(el().querySelector('app-acoes-selecao')).toBeNull();
    caixas.forEach((c) => c.dispatchEvent(new CustomEvent('ionChange', { detail: { checked: true } })));
    await estabilizar();
    expect(el().querySelector('app-acoes-selecao')?.textContent).toContain('3 selecionadas');

    el().querySelector<HTMLElement>('app-acoes-selecao ion-button[slot=end]')!.click();
    await new Promise((r) => setTimeout(r));
    expect(botoes.map((b) => b.text)).toEqual([
      'Passar a Em Curso (2)',
      'Passar a Resolvido (1)',
      'Rejeitar (2)',
      'Cancelar',
    ]);
    const [um, dois, ...resto] = http.match((p) => p.method === 'PATCH');
    expect(resto).toEqual([]);
    expect(um.request.url).toContain('/reportes/1/estado');
    expect(um.request.body.estado).toBe('Em Curso');
    um.flush({});
    dois.flush('falhou', { status: 409, statusText: 'Conflito' });
    await vi.waitFor(() => expect(toast).toHaveBeenCalledWith('1 avaria não foi alterada. Tenta outra vez.'));
    await daLista([reporteFalso({ id: '1', estado: 'Em Curso' }), ...lista.slice(1)]);
    expect(el().querySelector('app-acoes-selecao')?.textContent).toContain('1 selecionada');

    varias().click(); // sair do modo limpa a seleção
    await estabilizar();
    expect(el().querySelector('app-acoes-selecao')).toBeNull();
    expect(el().querySelector('app-reporte-card ion-checkbox')).toBeNull();
    localStorage.clear();
  });

  it('só os técnicos filtram por Rejeitado; ao sair da conta o filtro desaparece', async () => {
    const pagina = fixture.componentInstance as unknown as {
      opcoesEstado(): string[];
      alternarEstado(e: string): void;
    };
    await responder(reportes);
    expect(pagina.opcoesEstado()).not.toContain('Rejeitado');

    const auth = TestBed.inject(AuthService);
    const entrar = auth.entrar('joao@ipvc.pt', 'segredo123');
    http
      .expectOne((p) => p.url.endsWith('/auth/login'))
      .flush({ token: 't', utilizador: { id: '9', nome: 'João', email: 'joao@ipvc.pt', perfil: 'tecnico' } });
    await entrar;
    expect(pagina.opcoesEstado()).toContain('Rejeitado');
    pagina.alternarEstado('Rejeitado');
    pagina.alternarEstado('Pendente'); // tira-o: vem escolhido de início
    TestBed.tick();
    // Também apanha a fila por aprovar e o pedido do login, que este substituiu.
    const pedido = http
      .match((p) => p.url === url)
      .find((p) => p.request.params.getAll('estado')?.includes('Rejeitado'));
    expect(pedido?.request.params.getAll('estado')).toEqual(['Em Curso', 'Rejeitado']);

    auth.sair();
    expect((await responder(reportes)).params.getAll('estado')).toEqual(['Em Curso']);
    localStorage.clear();
  });

  it('mostra um cartão por avaria, pela ordem da API', async () => {
    const pedido = await responder(reportes);
    expect(pedido.params.get('limite')).toBe('100');
    expect(pedido.params.has('categoria')).toBe(false);
    expect(pedido.params.getAll('estado')).toEqual(['Pendente', 'Em Curso']); // as resolvidas não aparecem
    expect(titulos()).toEqual(['Ar condicionado não arrefece', 'Projetor sem cabo HDMI', 'Wi-Fi lento']);
    expect(el().querySelector('.varias')).toBeNull(); // só para técnicos
    expect(el().textContent).toContain('3 avarias');
  });

  it('os filtros e a ordem vão para a API, e limpar volta aos filtros iniciais', async () => {
    const pagina = fixture.componentInstance as unknown as {
      alternarCategoria(c: string): void;
      alternarEstado(e: string): void;
      ordem: { set(o: string): void };
      limparFiltros(): void;
    };
    await responder(reportes);
    pagina.alternarCategoria('Projetor');
    pagina.alternarCategoria('Wi-Fi');
    pagina.alternarEstado('Em Curso');
    pagina.alternarEstado('Resolvido');
    pagina.ordem.set('recentes');
    const { params } = await responder([reportes[1]]);
    expect(params.getAll('categoria')).toEqual(['Projetor', 'Wi-Fi']);
    expect(params.getAll('estado')).toEqual(['Pendente', 'Resolvido']);
    expect(params.get('ordem')).toBe('recentes');
    expect(el().querySelector('#avarias-filtrar ion-badge')?.textContent).toBe('4');

    pagina.alternarCategoria('Wi-Fi'); // outra vez tira-o
    expect((await responder([reportes[1]])).params.getAll('categoria')).toEqual(['Projetor']);
    pagina.limparFiltros();
    const limpo = await responder(reportes);
    expect(limpo.params.has('categoria')).toBe(false);
    expect(limpo.params.getAll('estado')).toEqual(['Pendente', 'Em Curso']);
    expect(el().querySelector('#avarias-filtrar ion-badge')?.textContent).toBe('2');
  });

  it('sem avarias por resolver diz onde estão as resolvidas', async () => {
    await responder([]);
    expect(el().textContent).toContain('Não há avarias por resolver');
    expect(el().textContent).toContain('escolhe Resolvido em Filtrar');
  });

  it('a pesquisa filtra por título, sala e sem ligar a acentos', async () => {
    await responder(reportes);
    const pesquisar = (valor: string) =>
      el()
        .querySelector('ion-searchbar')!
        .dispatchEvent(new CustomEvent('ionInput', { detail: { value: valor } }));

    pesquisar('ARREFECE');
    await estabilizar();
    expect(titulos()).toEqual(['Ar condicionado não arrefece']);

    pesquisar('biblioteca');
    await estabilizar();
    expect(titulos()).toEqual(['Wi-Fi lento']);
    expect(el().textContent).toContain('1 avaria encontrada');
  });

  it('sem resultados mostra a mensagem e o botão para limpar os filtros', async () => {
    await responder(reportes);
    el()
      .querySelector('ion-searchbar')!
      .dispatchEvent(new CustomEvent('ionInput', { detail: { value: 'elevador' } }));
    await estabilizar();
    expect(el().textContent).toContain('Nenhuma avaria encontrada');

    const limpar = [...el().querySelectorAll('ion-button')].find((b) => b.textContent?.includes('Limpar filtros'));
    (limpar as HTMLElement).click();
    await estabilizar();
    expect(titulos().length).toBe(3);
  });

  it('se a API falhar mostra o erro e deixa tentar outra vez', async () => {
    TestBed.tick();
    http.expectOne((p) => p.url === url).flush('falhou', { status: 500, statusText: 'Erro' });
    await estabilizar();
    expect(el().textContent).toContain('Não foi possível carregar as avarias');

    const tentar = [...el().querySelectorAll('ion-button')].find((b) => b.textContent?.includes('Tentar outra vez'));
    (tentar as HTMLElement).click();
    await responder(reportes);
    expect(titulos().length).toBe(3);
  });
});
