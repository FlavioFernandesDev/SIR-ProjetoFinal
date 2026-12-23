import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';

import { semNotificacoes } from '../../testing/notificacoes-falsas';
import { reporteFalso } from '../../testing/reportes-falsos';
import { CHAVE_SESSAO } from '../core/auth.service';
import type { Estado, Reporte } from '../core/modelos';
import { MudarEstadoComponent } from '../shared/mudar-estado.component';

import { AprovarPage } from './aprovar.page';

describe('aprovar e mudar o estado', () => {
  let http: HttpTestingController;
  const toast = vi.fn();
  let resposta: { role: string; data?: { values: { nota: string } } };

  beforeEach(() => {
    toast.mockClear();
    const utilizador = { id: '9', nome: 'João', email: 'joao@ipvc.pt', perfil: 'tecnico' };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        semNotificacoes,
        {
          provide: ToastController,
          useValue: { create: (o: { message: string }) => ({ present: () => toast(o.message) }) },
        },
        {
          provide: AlertController,
          useValue: { create: () => ({ present: () => undefined, onDidDismiss: async () => resposta }) },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => localStorage.clear());

  const estabilizar = async (fixture: ComponentFixture<unknown>) => {
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const pedirFila = (reportes: Reporte[]) => {
    TestBed.tick();
    http
      .expectOne((p) => p.method === 'GET' && p.params.get('estado') === 'Em Revisão')
      .flush({ total: reportes.length, pagina: 1, limite: 100, reportes });
  };

  it('aprovar passa o reporte a Pendente e tira-o da lista', async () => {
    const fixture = TestBed.createComponent(AprovarPage);
    fixture.detectChanges();
    pedirFila([reporteFalso({ id: '5', estado: 'Em Revisão' })]);
    await estabilizar(fixture);
    const el: HTMLElement = fixture.nativeElement;
    el.querySelector<HTMLElement>('app-mudar-estado ion-button')!.click();
    const pedido = http.expectOne((p) => p.method === 'PATCH' && p.url.endsWith('/reportes/5/estado'));
    expect(pedido.request.body.estado).toBe('Pendente');
    pedido.flush({ reporte: reporteFalso({ id: '5' }) });
    await vi.waitFor(() => expect(toast).toHaveBeenCalled());
    pedirFila([]);
    await estabilizar(fixture);
    expect(el.textContent).toContain('Nada por aprovar');
  });

  it('mostra as flags e rejeita com uma nota', async () => {
    const fixture = TestBed.createComponent(AprovarPage);
    fixture.detectChanges();
    const flags = [{ motivo: 'BAD_PHOTO' as const, descricao: 'A foto mostra um gato.' }];
    pedirFila([
      reporteFalso({ id: '5', estado: 'Em Revisão', flags }),
      reporteFalso({ id: '6', estado: 'Em Revisão' }),
    ]);
    await estabilizar(fixture);
    const el: HTMLElement = fixture.nativeElement;
    const [comFlags, semVerificacao] = Array.from(el.querySelectorAll('app-flags'));
    expect(comFlags.textContent).toContain('Foto suspeita');
    expect(comFlags.textContent).toContain('A foto mostra um gato.');
    expect(semVerificacao.textContent).toContain('Sem verificação automática.');

    resposta = { role: 'confirm', data: { values: { nota: 'É falso' } } };
    el.querySelectorAll<HTMLElement>('app-mudar-estado ion-button')[1].click();
    await new Promise((r) => setTimeout(r));
    const pedido = http.expectOne((p) => p.method === 'PATCH' && p.url.endsWith('/reportes/5/estado'));
    expect(pedido.request.body).toEqual({ estado: 'Rejeitado', nota: 'É falso' });
    pedido.flush({ reporte: reporteFalso({ id: '5', estado: 'Rejeitado' }) });
    await vi.waitFor(() => expect(toast).toHaveBeenCalledWith('Reporte rejeitado.'));
  });

  function botaoPara(estado: Estado): HTMLElement | null {
    const fixture = TestBed.createComponent(MudarEstadoComponent);
    fixture.componentRef.setInput('reporte', reporteFalso({ id: '5', estado }));
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('ion-button');
  }

  it('começar e resolver enviam a nota; se desistir não envia nada', async () => {
    resposta = { role: 'cancel' };
    botaoPara('Pendente')!.click();
    await new Promise((r) => setTimeout(r));
    http.expectNone((p) => p.method === 'PATCH');

    resposta = { role: 'confirm', data: { values: { nota: '  Cabo trocado ' } } };
    for (const [de, para] of [
      ['Pendente', 'Em Curso'],
      ['Em Curso', 'Resolvido'],
    ] as const) {
      botaoPara(de)!.click();
      await new Promise((r) => setTimeout(r));
      const pedido = http.expectOne((p) => p.method === 'PATCH');
      expect(pedido.request.body).toEqual({ estado: para, nota: 'Cabo trocado' });
      pedido.flush({ reporte: reporteFalso({ estado: para }) });
    }
    expect(botaoPara('Resolvido')).toBeNull();
    expect(botaoPara('Rejeitado')).toBeNull();
  });

  it('no menu do cartão mostra as ações de cada estado e envia a escolhida', async () => {
    const abrir = async (estado: Estado) => {
      const fixture = TestBed.createComponent(MudarEstadoComponent);
      fixture.componentRef.setInput('reporte', reporteFalso({ id: '5', estado }));
      fixture.componentRef.setInput('menu', true);
      fixture.detectChanges();
      const popover: HTMLElement | null = fixture.nativeElement.querySelector('ion-popover');
      popover?.dispatchEvent(new CustomEvent('ionMount'));
      fixture.detectChanges();
      return Array.from(popover?.querySelectorAll<HTMLElement>('ion-item') ?? []);
    };
    const textos = (itens: HTMLElement[]) => itens.map((i) => i.textContent?.trim());

    expect(textos(await abrir('Em Curso'))).toEqual(['Passar a Resolvido']);
    expect(await abrir('Resolvido')).toEqual([]);

    const itens = await abrir('Pendente');
    expect(textos(itens)).toEqual(['Passar a Em Curso', 'Rejeitar']);
    resposta = { role: 'confirm', data: { values: { nota: '' } } };
    itens[1].click();
    await new Promise((r) => setTimeout(r));
    const pedido = http.expectOne((p) => p.method === 'PATCH');
    expect(pedido.request.body.estado).toBe('Rejeitado');
    pedido.flush({ reporte: reporteFalso({ estado: 'Rejeitado' }) });
  });
});
