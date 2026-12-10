import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { reporteFalso } from '../../testing/reportes-falsos';
import { AuthService, CHAVE_SESSAO } from '../core/auth.service';
import type { Reporte } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';

import { MeusReportesPage } from './meus-reportes.page';

describe('MeusReportesPage', () => {
  let fixture: ComponentFixture<MeusReportesPage>;
  let http: HttpTestingController;

  const texto = (): string => fixture.nativeElement.textContent;

  function pedido() {
    TestBed.tick();
    return http.expectOne((p) => p.url === `${TestBed.inject(ReportesService).url}/meus`);
  }

  async function responder(reportes: Reporte[]): Promise<void> {
    pedido().flush({ total: reportes.length, pagina: 1, limite: 100, reportes });
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => {
    const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MeusReportesPage);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('mostra os reportes do utilizador', async () => {
    await responder([reporteFalso({ id: '1', titulo: 'Porta não fecha' }), reporteFalso({ id: '2' })]);
    expect(fixture.nativeElement.querySelectorAll('app-reporte-card')).toHaveLength(2);
    expect(texto()).toContain('Porta não fecha');
  });

  it('enquanto carrega mostra cartões esqueleto, que saem quando chegam os reportes', async () => {
    const esqueletos = () => fixture.nativeElement.querySelectorAll('app-reporte-esqueleto').length;
    expect(esqueletos()).toBe(3);
    await responder([reporteFalso({ id: '1' })]);
    expect(esqueletos()).toBe(0);
  });

  it('sem reportes mostra o estado vazio', async () => {
    await responder([]);
    expect(texto()).toContain('Ainda não reportaste avarias');
  });

  it('se a API falhar mostra o erro', async () => {
    pedido().flush({ erro: 'x' }, { status: 500, statusText: 'x' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(texto()).toContain('Não foi possível carregar os teus reportes');
  });

  it('se a sessão acabar esconde os reportes e não volta a pedir', async () => {
    await responder([reporteFalso({ id: '1' })]);
    TestBed.inject(AuthService).sair();
    TestBed.tick();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-reporte-card')).toBeNull();
    expect(texto()).toContain('A tua sessão terminou');
  });
});
