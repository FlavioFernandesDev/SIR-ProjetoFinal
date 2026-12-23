import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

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
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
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

  it('um técnico vê quantas avarias há em cada estado e filtra por elas', async () => {
    http.match(() => true);
    TestBed.resetTestingModule();
    const utilizador = { id: '9', nome: 'João', email: 'joao@ipvc.pt', perfil: 'tecnico' };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AvariasPage);
    fixture.detectChanges();
    const numeros: Record<string, number> = { Pendente: 5, 'Em Curso': 2, Resolvido: 9 };
    const responderTudo = async () => {
      TestBed.tick();
      const pedidos = http.match((p) => p.url === url);
      for (const p of pedidos) {
        const total = numeros[p.request.params.get('estado') ?? ''] ?? 0;
        p.flush({ total, pagina: 1, limite: 100, reportes: [] });
      }
      await estabilizar();
      return pedidos.map((p) => p.request.params);
    };
    await responderTudo();
    const quadrados = () => [...el().querySelectorAll('.estados .numero')].map((n) => n.textContent);
    expect(quadrados()).toEqual(['16', '5', '2', '9']);

    el()
      .querySelector('.estados')!
      .dispatchEvent(new CustomEvent('ionChange', { detail: { value: 'Em Curso' } }));
    const pedidos = await responderTudo();
    expect(pedidos.map((p) => [p.get('estado'), p.get('limite')])).toEqual([['Em Curso', '100']]);
    expect(quadrados()).toEqual(['16', '5', '2', '9']);
    localStorage.clear();
  });

  it('mostra um cartão por avaria, pela ordem da API', async () => {
    const pedido = await responder(reportes);
    expect(pedido.params.get('limite')).toBe('100');
    expect(pedido.params.has('categoria')).toBe(false);
    expect(titulos()).toEqual(['Ar condicionado não arrefece', 'Projetor sem cabo HDMI', 'Wi-Fi lento']);
    expect(el().textContent).toContain('3 avarias, primeiro as que afetam mais pessoas');
  });

  it('escolher uma categoria volta a pedir à API com esse filtro', async () => {
    await responder(reportes);
    const projetor = [...el().querySelectorAll('ion-chip')].find((c) => c.textContent?.includes('Projetor'));
    (projetor as HTMLElement).click();
    const pedido = await responder([reportes[1]]);
    expect(pedido.params.get('categoria')).toBe('Projetor');
    expect(projetor?.getAttribute('aria-pressed')).toBe('true');
    expect(titulos()).toEqual(['Projetor sem cabo HDMI']);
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
