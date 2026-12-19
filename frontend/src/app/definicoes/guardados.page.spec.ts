import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ToastController } from '@ionic/angular';

import { reporteFalso } from '../../testing/reportes-falsos';
import { CHAVE_SESSAO } from '../core/auth.service';
import type { Reporte } from '../core/modelos';

import { GuardadosPage } from './guardados.page';

describe('GuardadosPage', () => {
  let fixture: ComponentFixture<GuardadosPage>;
  let http: HttpTestingController;
  const toast = vi.fn();

  const el = (): HTMLElement => fixture.nativeElement;
  const cartoes = (): number => el().querySelectorAll('app-reporte-card').length;

  async function estabilizar(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function responder(reportes: Reporte[]): Promise<void> {
    TestBed.tick();
    http
      .expectOne((p) => p.url.endsWith('/reportes/guardados'))
      .flush({ total: reportes.length, pagina: 1, limite: 100, reportes });
    await estabilizar();
  }

  beforeEach(() => {
    toast.mockClear();
    const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ToastController,
          useValue: { create: (o: { message: string }) => ({ present: () => toast(o.message) }) },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GuardadosPage);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('mostra cartões esqueleto e depois as avarias guardadas', async () => {
    expect(el().querySelectorAll('app-reporte-esqueleto')).toHaveLength(3);
    await responder([reporteFalso({ id: '1', guardado: true }), reporteFalso({ id: '2', guardado: true })]);
    expect(el().querySelectorAll('app-reporte-esqueleto')).toHaveLength(0);
    expect(cartoes()).toBe(2);
  });

  it('sem guardados mostra o estado vazio', async () => {
    await responder([]);
    expect(el().textContent).toContain('Sem avarias guardadas');
  });

  it('retirar um guardado tira logo o cartão da lista', async () => {
    await responder([reporteFalso({ id: '1', guardado: true })]);
    el().querySelector<HTMLElement>('app-guardar ion-button')!.click();
    fixture.detectChanges();
    expect(cartoes()).toBe(0);
    http.expectOne((p) => p.method === 'DELETE' && p.url.endsWith('/reportes/1/guardar')).flush({ guardado: false });
    await estabilizar();
    expect(el().textContent).toContain('Sem avarias guardadas');
  });

  it('se a API falhar o cartão volta e avisa', async () => {
    await responder([reporteFalso({ id: '1', guardado: true })]);
    el().querySelector<HTMLElement>('app-guardar ion-button')!.click();
    http.expectOne((p) => p.url.endsWith('/reportes/1/guardar')).flush({}, { status: 500, statusText: 'x' });
    await estabilizar();
    expect(cartoes()).toBe(1);
    expect(toast).toHaveBeenCalledTimes(1);
  });
});
