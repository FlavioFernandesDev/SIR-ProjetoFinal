import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { FormGroup } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { NavController, ToastController } from '@ionic/angular';

import { CHAVE_SESSAO } from '../core/auth.service';

import { PalavraPassePage } from './palavra-passe.page';

interface Privados {
  form: FormGroup;
  guardar(): Promise<void>;
}

describe('PalavraPassePage', () => {
  const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' };
  let fixture: ComponentFixture<PalavraPassePage>;
  let pagina: Privados;
  let http: HttpTestingController;
  const toast = vi.fn();
  let voltar: ReturnType<typeof vi.spyOn>;

  const pedido = () => http.expectOne((p) => p.method === 'PATCH' && p.url.endsWith('/auth/me'));

  beforeEach(() => {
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
    voltar = vi.spyOn(TestBed.inject(NavController), 'navigateBack').mockResolvedValue(true);
    fixture = TestBed.createComponent(PalavraPassePage);
    pagina = fixture.componentInstance as unknown as Privados;
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('pede a atual, 8 caracteres e a confirmação igual', async () => {
    pagina.form.patchValue({ password: 'nova1' });
    await pagina.guardar(); // inválido: não faz pedido
    expect(pagina.form.get('passwordAtual')?.invalid).toBe(true);
    expect(pagina.form.get('password')?.invalid).toBe(true);
    expect(pagina.form.get('confirmar')?.invalid).toBe(true);
  });

  it('muda a palavra-passe e volta às definições', async () => {
    pagina.form.setValue({ password: 'nova12345', passwordAtual: 'antiga123', confirmar: 'nova12345' });
    const envio = pagina.guardar();
    const req = pedido();
    expect([...(req.request.body as FormData).entries()]).toEqual([
      ['password', 'nova12345'],
      ['passwordAtual', 'antiga123'],
    ]);
    req.flush({ utilizador });
    await envio;
    expect(voltar).toHaveBeenCalledWith('/tabs/definicoes');
    expect(toast).toHaveBeenCalledWith('Palavra-passe alterada com sucesso.');
  });

  it('com a atual errada mostra o erro e fica na página', async () => {
    pagina.form.setValue({ password: 'nova12345', passwordAtual: 'errada123', confirmar: 'nova12345' });
    const envio = pagina.guardar();
    pedido().flush({ erro: 'A palavra-passe atual está incorreta' }, { status: 400, statusText: 'x' });
    await envio;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('A palavra-passe atual está incorreta.');
    expect(voltar).not.toHaveBeenCalled();
  });
});
