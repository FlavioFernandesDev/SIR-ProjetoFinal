import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { NavController } from '@ionic/angular';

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
    navegar = vi.spyOn(TestBed.inject(NavController), 'navigateRoot').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    return fixture.componentInstance as unknown as {
      form: { setValue(v: unknown): void };
      enviar(): Promise<void>;
      voltar(): void;
    };
  }

  it('não tem barra no topo: mostra o logo e o título', () => {
    criar(null);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('ion-header')).toBeNull();
    expect(el.querySelector('app-marca')).not.toBeNull();
    expect(el.querySelector('h1')?.textContent).toContain('Entrar');
  });

  it('depois de entrar volta à página que pediu sessão', async () => {
    const pagina = criar('/tabs/reportar');
    pagina.form.setValue({ nome: '', email: 'ana@ipvc.pt', password: 'segredo123' });
    const envio = pagina.enviar();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush({
      token: 't',
      utilizador: { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' },
    });
    await envio;
    expect(navegar).toHaveBeenCalledWith('/tabs/reportar', { animated: false });
  });

  it('"Voltar às avarias" volta às avarias', () => {
    const pagina = criar('/tabs/reportar');
    pagina.voltar();
    expect(navegar).toHaveBeenCalledWith('/tabs/avarias', { animated: false });
  });
});
