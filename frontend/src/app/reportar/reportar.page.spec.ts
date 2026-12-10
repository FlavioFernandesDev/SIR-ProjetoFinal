import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { WritableSignal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, ToastController } from '@ionic/angular';

import { reporteFalso } from '../../testing/reportes-falsos';
import { authInterceptor } from '../core/auth.interceptor';
import { CHAVE_SESSAO } from '../core/auth.service';
import { CampusService } from '../core/campus.service';
import { ReportesService } from '../core/reportes.service';

import { ReportarPage } from './reportar.page';

describe('ReportarPage', () => {
  let fixture: ComponentFixture<ReportarPage>;
  let http: HttpTestingController;
  let url: string;
  // Acesso ao formulário e aos métodos protegidos, só para os testes.
  let pagina: {
    form: { setValue(valor: unknown): void; patchValue(valor: unknown): void; value: unknown };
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
    expect(el().textContent).toContain('Para criar, falta: categoria, título, bloco e piso.');

    pagina.form.patchValue({ categoria: 'Tomada', titulo: 'Tomadas sem corrente' });
    fixture.detectChanges();
    expect(el().textContent).toContain('Para criar, falta: bloco e piso.');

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
    const navegar = vi.spyOn(TestBed.inject(NavController), 'navigateForward').mockResolvedValue(true);
    preencher();
    const envio = pagina.enviar();
    http
      .expectOne((p) => p.method === 'POST')
      .flush({ erro: 'Sessão inválida ou expirada' }, { status: 401, statusText: 'x' });
    await envio;
    expect(navegar).toHaveBeenCalledWith(['/login'], { queryParams: { voltar: '/tabs/reportar' } });
  });

  it('não mostra a sessão nem o Sair (terminar sessão está nas Definições)', () => {
    comSessao();
    criar();
    expect(el().textContent).not.toContain('Sessão iniciada');
    expect(el().textContent).not.toContain('Sair');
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

  it('num reporte semelhante que é meu não há botão de votar', async () => {
    criar();
    preencher();
    await vi.advanceTimersByTimeAsync(450);
    http
      .expectOne((p) => p.url === `${url}/semelhantes`)
      .flush({ total: 1, reportes: [reporteFalso({ id: '9', titulo: 'O meu projetor', jaVotei: true, meu: true })] });
    fixture.detectChanges();
    expect(el().querySelector('.semelhantes')?.textContent).toContain('O meu projetor');
    expect(el().querySelector('.semelhantes ion-button')).toBeNull();
  });

  it('sugere as salas do bloco e piso escolhidos; escolher uma preenche o local', () => {
    criar();
    const campus = TestBed.inject(CampusService);
    (campus.salas as unknown as WritableSignal<unknown>).set([
      { id: '1', nome: 'A.2.5', bloco: 'A', piso: 2 },
      { id: '2', nome: 'Auditório', bloco: 'A', piso: 2 },
      { id: '3', nome: 'Auditório B', bloco: 'B', piso: 1 },
    ]);
    const sugestoes = () => [...el().querySelectorAll<HTMLElement>('.sugestoes ion-item')];
    fixture.detectChanges();
    expect(sugestoes()).toHaveLength(0);

    el().querySelector('.sala')?.dispatchEvent(new FocusEvent('focusin'));
    pagina.form.patchValue({ sala: 'audito' });
    fixture.detectChanges();
    expect(sugestoes()).toHaveLength(2);

    pagina.form.patchValue({ bloco: 'A' });
    fixture.detectChanges();
    expect(sugestoes()).toHaveLength(1);
    sugestoes()[0].click();
    fixture.detectChanges();
    expect(pagina.form.value).toMatchObject({ bloco: 'A', piso: 2, sala: 'Auditório' });
    expect(sugestoes()).toHaveLength(0);
  });

  it('se um técnico remover o bloco escolhido, tem de se escolher outra vez', () => {
    criar();
    preencher();
    const campus = TestBed.inject(CampusService);
    (campus.blocos as unknown as WritableSignal<string[]>).set(['B']);
    fixture.detectChanges();
    expect(pagina.form.value).toMatchObject({ bloco: null, piso: null });
  });

  it('os pisos são os do bloco escolhido; ao trocar de bloco, só se mantém o piso se lá existir', () => {
    criar();
    vi.spyOn(TestBed.inject(CampusService), 'pisosDe').mockImplementation((b) => (b === 'B' ? [0, 1] : [0, 1, 2]));
    const opcoes = () => el().querySelectorAll('ion-select[formControlName="piso"] ion-select-option').length;
    expect(el().querySelector('ion-select[formControlName="piso"] ion-select-option')?.textContent).toBe(
      'Escolhe o bloco',
    );
    pagina.form.patchValue({ bloco: 'A', piso: 2 });
    fixture.detectChanges();
    expect(opcoes()).toBe(3);
    pagina.form.patchValue({ bloco: 'B' });
    fixture.detectChanges();
    expect(opcoes()).toBe(2);
    expect(pagina.form.value).toMatchObject({ piso: null });
    pagina.form.patchValue({ piso: 1 });
    pagina.form.patchValue({ bloco: 'A' });
    fixture.detectChanges();
    expect(pagina.form.value).toMatchObject({ piso: 1 });
  });
});
