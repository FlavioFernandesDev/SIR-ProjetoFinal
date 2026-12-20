import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';

import { environment } from '../../environments/environment';

import { LoginPage } from './login.page';

describe('LoginPage', () => {
  let http: HttpTestingController;
  let navegar: ReturnType<typeof vi.spyOn>;

  function criar(voltar: string | null) {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(voltar ? { voltar } : {}) } },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    return fixture.componentInstance as unknown as {
      form: { setValue(v: unknown): void };
      enviar(): Promise<void>;
      fechar(): void;
    };
  }

  it('depois de entrar volta à página que pediu sessão', async () => {
    const pagina = criar('/tabs/reportar');
    pagina.form.setValue({ nome: '', email: 'ana@ipvc.pt', password: 'segredo123' });
    const envio = pagina.enviar();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush({
      token: 't',
      utilizador: { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' },
    });
    await envio;
    expect(navegar).toHaveBeenCalledWith('/tabs/reportar', { replaceUrl: true });
  });

  it('Fechar volta às avarias', () => {
    const pagina = criar('/tabs/reportar');
    pagina.fechar();
    expect(navegar).toHaveBeenCalledWith('/tabs/avarias', { replaceUrl: true });
  });
});
