import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AlertController, ToastController, type AlertButton, type AlertOptions } from '@ionic/angular';

import { AuthService, CHAVE_SESSAO } from '../core/auth.service';

import { PerfilPage } from './perfil.page';

describe('PerfilPage', () => {
  const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' };
  let fixture: ComponentFixture<PerfilPage>;
  let http: HttpTestingController;

  /** Alertas abertos: `tocar` faz o mesmo que carregar no último botão com estes valores. */
  let alertas: { opcoes: AlertOptions; message?: unknown; tocar(valores: object): Promise<unknown> }[];
  const toast = vi.fn();

  function criarAlerta(opcoes: AlertOptions) {
    let fechar!: () => void;
    const fechado = new Promise<void>((ok) => (fechar = ok));
    const alerta = {
      opcoes,
      message: opcoes.message as unknown,
      present: async () => undefined,
      querySelector: () => null,
      onDidDismiss: () => fechado,
      async tocar(valores: object) {
        const resposta = await (opcoes.buttons!.at(-1) as AlertButton).handler!(valores);
        if (resposta !== false) fechar();
        return resposta;
      },
    };
    alertas.push(alerta);
    return Promise.resolve(alerta);
  }

  const esperar = () => new Promise((ok) => setTimeout(ok));
  const pagina = () =>
    fixture.componentInstance as unknown as { mudarNome(): Promise<void>; fotoEscolhida(e: unknown): Promise<void> };

  const el = (): HTMLElement => fixture.nativeElement;

  function pedido() {
    TestBed.tick();
    return http.expectOne((p) => p.url.endsWith('/auth/me'));
  }

  beforeEach(() => {
    alertas = [];
    toast.mockClear();
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AlertController, useValue: { create: criarAlerta } },
        {
          provide: ToastController,
          useValue: { create: (o: { message: string }) => ({ present: () => toast(o.message) }) },
        },
      ],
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
    expect(el().querySelector('h1')?.textContent?.trim()).toBe('Olá, Ana');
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
    expect(el().querySelector('h1')?.textContent?.trim()).toBe('Olá, Ana');
  });

  it('mudar o nome pede primeiro a palavra-passe e só avança se estiver certa', async () => {
    pedido();
    void pagina().mudarNome();
    await esperar();
    const confirmar = () => http.expectOne((p) => p.url.endsWith('/auth/me/confirmar'));

    const errada = alertas[0].tocar({ password: 'errada123' });
    confirmar().flush({ erro: 'A palavra-passe atual está incorreta' }, { status: 400, statusText: 'x' });
    expect(await errada).toBe(false);
    expect(alertas[0].message).toBe('A palavra-passe atual está incorreta.');
    expect(alertas).toHaveLength(1);

    const certa = alertas[0].tocar({ password: 'certa1234' });
    confirmar().flush(null, { status: 204, statusText: 'x' });
    expect(await certa).toBe(true);
    await esperar();
    expect(alertas[1].opcoes.header).toBe('Mudar nome');
    expect(await alertas[1].tocar({ nome: ' A ' })).toBe(false);

    const guardar = alertas[1].tocar({ nome: ' Ana Costa ' });
    const req = http.expectOne((p) => p.method === 'PATCH');
    expect(Object.fromEntries((req.request.body as FormData).entries())).toEqual({
      nome: 'Ana Costa',
      passwordAtual: 'certa1234',
    });
    req.flush({ utilizador: { ...utilizador, nome: 'Ana Costa' } });
    await guardar;
    await esperar();
    fixture.detectChanges();
    expect(el().querySelector('h1')?.textContent?.trim()).toBe('Olá, Ana Costa');
    expect(toast).toHaveBeenCalledWith('Nome alterado com sucesso.');
  });

  it('avisa quando a foto muda', async () => {
    pedido();
    const envio = pagina().fotoEscolhida({
      target: { files: [new File(['x'], 'a', { type: 'image/png' })], value: '' },
    });
    await esperar();
    http.expectOne((p) => p.method === 'PATCH').flush({ utilizador });
    await envio;
    expect(toast).toHaveBeenCalledWith('Foto alterada com sucesso.');
  });

  it('recusa um ficheiro que não é foto', async () => {
    pedido();
    await pagina().fotoEscolhida({ target: { files: [new File(['x'], 'a', { type: 'text/plain' })], value: '' } });
    expect(toast).toHaveBeenCalledWith('A foto tem de ser JPG, PNG ou WebP.');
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
