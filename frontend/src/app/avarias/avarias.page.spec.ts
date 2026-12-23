import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { reporteFalso } from '../../testing/reportes-falsos';
import { AuthService } from '../core/auth.service';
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

  it('mostra um cartão por avaria, pela ordem da API', async () => {
    const pedido = await responder(reportes);
    expect(pedido.params.get('limite')).toBe('100');
    expect(pedido.params.has('categoria')).toBe(false);
    expect(titulos()).toEqual(['Ar condicionado não arrefece', 'Projetor sem cabo HDMI', 'Wi-Fi lento']);
    expect(el().textContent).toContain('3 avarias');
  });

  it('os filtros e a ordem vão para a API, e limpar volta a pedir tudo', async () => {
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
    pagina.ordem.set('recentes');
    const { params } = await responder([reportes[1]]);
    expect(params.getAll('categoria')).toEqual(['Projetor', 'Wi-Fi']);
    expect(params.getAll('estado')).toEqual(['Em Curso']);
    expect(params.get('ordem')).toBe('recentes');
    expect(el().querySelector('#avarias-filtrar ion-badge')?.textContent).toBe('3');

    pagina.alternarCategoria('Wi-Fi'); // outra vez tira-o
    expect((await responder([reportes[1]])).params.getAll('categoria')).toEqual(['Projetor']);
    pagina.limparFiltros();
    expect((await responder(reportes)).params.has('categoria')).toBe(false);
    expect(el().querySelector('#avarias-filtrar ion-badge')).toBeNull();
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
