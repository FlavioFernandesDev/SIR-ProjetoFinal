import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { FormGroup } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { NavController, ToastController } from '@ionic/angular';

import { AuthService, CHAVE_SESSAO } from '../core/auth.service';

import { EditarPerfilPage } from './editar-perfil.page';

interface Privados {
  form: FormGroup;
  mudou(): boolean;
  guardar(): Promise<void>;
  fotoEscolhida(evento: unknown): Promise<void>;
}

describe('EditarPerfilPage', () => {
  const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' };
  let fixture: ComponentFixture<EditarPerfilPage>;
  let pagina: Privados;
  let http: HttpTestingController;
  let voltar: ReturnType<typeof vi.spyOn>;

  const pedido = () => http.expectOne((p) => p.method === 'PATCH' && p.url.endsWith('/auth/me'));

  beforeEach(() => {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ToastController, useValue: { create: () => ({ present: () => undefined }) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    voltar = vi.spyOn(TestBed.inject(NavController), 'navigateBack').mockResolvedValue(true);
    fixture = TestBed.createComponent(EditarPerfilPage);
    pagina = fixture.componentInstance as unknown as Privados;
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('começa com o nome atual e sem nada para guardar', () => {
    expect(pagina.form.value.nome).toBe('Ana');
    expect(pagina.mudou()).toBe(false);
  });

  it('muda só o nome, atualiza a sessão e volta ao perfil', async () => {
    pagina.form.patchValue({ nome: ' Ana Costa ' });
    const envio = pagina.guardar();
    const req = pedido();
    expect([...(req.request.body as FormData).keys()]).toEqual(['nome']);
    req.flush({ utilizador: { ...utilizador, nome: 'Ana Costa' } });
    await envio;
    expect(TestBed.inject(AuthService).utilizador()?.nome).toBe('Ana Costa');
    expect(JSON.parse(localStorage.getItem(CHAVE_SESSAO)!)).toMatchObject({
      token: 't',
      utilizador: { nome: 'Ana Costa' },
    });
    expect(voltar).toHaveBeenCalledWith('/perfil', { replaceUrl: true });
  });

  it('para mudar a palavra-passe pede a atual, 8 caracteres e a confirmação igual', async () => {
    pagina.form.patchValue({ password: 'nova1' });
    await pagina.guardar(); // inválido: não faz pedido
    expect(pagina.form.get('passwordAtual')?.invalid).toBe(true);
    expect(pagina.form.get('password')?.invalid).toBe(true);
    expect(pagina.form.get('confirmar')?.invalid).toBe(true);

    pagina.form.patchValue({ password: 'nova12345', passwordAtual: 'antiga123', confirmar: 'nova12345' });
    const envio = pagina.guardar();
    const req = pedido();
    const corpo = req.request.body as FormData;
    expect([corpo.get('password'), corpo.get('passwordAtual')]).toEqual(['nova12345', 'antiga123']);
    expect(corpo.has('confirmar')).toBe(false);
    req.flush({ erro: 'A palavra-passe atual está incorreta' }, { status: 400, statusText: 'x' });
    await envio;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('A palavra-passe atual está incorreta.');
    expect(voltar).not.toHaveBeenCalled();
  });

  it('envia a foto escolhida e recusa outros ficheiros', async () => {
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => undefined;
    const escolher = (tipo: string) =>
      pagina.fotoEscolhida({ target: { files: [new File(['x'], 'a', { type: tipo })], value: '' } });
    await escolher('text/plain');
    expect(pagina.mudou()).toBe(false);
    await escolher('image/png');
    expect(pagina.mudou()).toBe(true);

    const envio = pagina.guardar();
    const req = pedido();
    expect((req.request.body as FormData).get('foto')).toBeInstanceOf(File);
    req.flush({ utilizador: { ...utilizador, foto: 'https://exemplo.pt/a.png' } });
    await envio;
    expect(TestBed.inject(AuthService).utilizador()?.foto).toBe('https://exemplo.pt/a.png');
  });
});
