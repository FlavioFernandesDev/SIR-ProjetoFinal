import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NavController, ToastController } from '@ionic/angular';

import { reporteFalso } from '../../testing/reportes-falsos';
import { authInterceptor } from '../core/auth.interceptor';
import { AuthService, CHAVE_SESSAO } from '../core/auth.service';
import { ReportesService } from '../core/reportes.service';

import { ReportarPage } from './reportar.page';

describe('ReportarPage', () => {
  let fixture: ComponentFixture<ReportarPage>;
  let http: HttpTestingController;
  let url: string;
  // Acesso ao formulário e aos métodos protegidos, só para os testes.
  let pagina: {
    form: { setValue(valor: unknown): void; patchValue(valor: unknown): void };
    enviar(): Promise<void>;
    semelhantes(): unknown[];
  };

  const el = (): HTMLElement => fixture.nativeElement;

  function preencher(): void {
    pagina.form.setValue({
      titulo: '  Projetor sem cabo HDMI ',
      descricao: 'O cabo da mesa do professor desapareceu.',
      categoria: 'Projetor',
      bloco: 'A',
      piso: 2,
      sala: 'A.2.5',
    });
  }

  function comSessao(): void {
    localStorage.setItem(
      CHAVE_SESSAO,
      JSON.stringify({ token: 't', utilizador: { id: '1', nome: 'Ana', email: 'a@ipvc.pt', perfil: 'membro' } }),
    );
  }

  function criar(): void {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    url = TestBed.inject(ReportesService).url;
    fixture = TestBed.createComponent(ReportarPage);
    pagina = fixture.componentInstance as unknown as typeof pagina;
    fixture.detectChanges();
  }

  function espiarToast() {
    const falso = { present: () => Promise.resolve() } as HTMLIonToastElement;
    return vi.spyOn(TestBed.inject(ToastController), 'create').mockResolvedValue(falso);
  }

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    http.match(() => true); // ignora pedidos de semelhantes que ficaram pendentes
    vi.useRealTimers();
  });

  it('o botão Criar está desativado e diz o que falta até o formulário estar completo', () => {
    criar();
    const botao = () => el().querySelector('ion-button[type="submit"]') as HTMLElement & { disabled: boolean };
    expect(botao().disabled).toBe(true);
    expect(el().textContent).toContain('Para criar, falta: categoria, título, descrição, bloco e piso.');

    pagina.form.patchValue({ categoria: 'Tomada', titulo: 'Tomadas sem corrente' });
    fixture.detectChanges();
    expect(el().textContent).toContain('Para criar, falta: descrição, bloco e piso.');

    preencher();
    fixture.detectChanges();
    expect(botao().disabled).toBe(false);
    expect(el().textContent).not.toContain('Para criar, falta');
  });

  it('com campos em falta não envia nada (ex.: Enter num campo)', async () => {
    comSessao();
    criar();
    await pagina.enviar();
    fixture.detectChanges();
    http.expectNone((p) => p.method === 'POST');
  });

  it('envia em multipart com o local no formato local[...] e mostra a confirmação', async () => {
    comSessao();
    criar();
    const toast = espiarToast();
    preencher();
    const envio = pagina.enviar();
    const pedido = http.expectOne((p) => p.method === 'POST' && p.url === url);
    const corpo = pedido.request.body as FormData;
    expect(pedido.request.headers.get('Authorization')).toBe('Bearer t');
    expect(corpo.get('titulo')).toBe('Projetor sem cabo HDMI');
    expect(corpo.get('categoria')).toBe('Projetor');
    expect(corpo.get('local[bloco]')).toBe('A');
    expect(corpo.get('local[piso]')).toBe('2');
    expect(corpo.get('local[sala]')).toBe('A.2.5');
    expect(corpo.has('foto')).toBe(false);
    pedido.flush(
      { reporte: reporteFalso({ titulo: 'Projetor sem cabo HDMI' }) },
      { status: 201, statusText: 'Created' },
    );
    await envio.catch(() => undefined); // o scrollToTop do ion-content não existe no jsdom
    fixture.detectChanges();
    expect(el().textContent).toContain('Reporte enviado!');
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Reporte criado com sucesso.', position: 'top', swipeGesture: 'vertical' }),
    );
  });

  it('mostra o erro da API se o envio falhar', async () => {
    comSessao();
    criar();
    const toast = espiarToast();
    preencher();
    const envio = pagina.enviar();
    http
      .expectOne((p) => p.method === 'POST')
      .flush({ erro: 'A foto não pode ter mais de 5 MB' }, { status: 413, statusText: 'x' });
    await envio;
    fixture.detectChanges();
    expect(el().textContent).toContain('A foto não pode ter mais de 5 MB');
    expect(toast).not.toHaveBeenCalled();
  });

  it('se a sessão expirou (401) vai para o login e volta ao Reportar depois', async () => {
    comSessao();
    criar();
    const navegar = vi.spyOn(TestBed.inject(NavController), 'navigateRoot').mockResolvedValue(true);
    preencher();
    const envio = pagina.enviar();
    http
      .expectOne((p) => p.method === 'POST')
      .flush({ erro: 'Sessão inválida ou expirada' }, { status: 401, statusText: 'x' });
    await envio;
    expect(navegar).toHaveBeenCalledWith(['/login'], { queryParams: { voltar: '/tabs/reportar' }, animated: false });
  });

  it('Sair termina a sessão e volta às avarias', () => {
    comSessao();
    criar();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    (fixture.componentInstance as unknown as { sair(): void }).sair();
    expect(TestBed.inject(AuthService).autenticado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith('/tabs/avarias');
  });

  it('com bloco, piso e categoria procura reportes semelhantes e mostra-os', async () => {
    criar();
    preencher();
    await vi.advanceTimersByTimeAsync(450);
    const pedido = http.expectOne((p) => p.url === `${url}/semelhantes`);
    expect(pedido.request.params.get('bloco')).toBe('A');
    expect(pedido.request.params.get('piso')).toBe('2');
    expect(pedido.request.params.get('categoria')).toBe('Projetor');
    expect(pedido.request.params.get('sala')).toBe('A.2.5');
    pedido.flush({ total: 1, reportes: [reporteFalso({ id: '9', titulo: 'Projetor sem HDMI', totalVotos: 9 })] });
    fixture.detectChanges();
    expect(el().textContent).toContain('Já existe um reporte parecido aqui');
    expect(el().textContent).toContain('Projetor sem HDMI');
    expect(el().textContent).toContain('Também me afeta');
  });
});
