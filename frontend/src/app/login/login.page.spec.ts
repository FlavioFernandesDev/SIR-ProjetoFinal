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

  it('tem só a seta para voltar no topo, e o logo e o título no conteúdo', () => {
    criar(null);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const seta = el.querySelector('ion-header ion-buttons[slot="start"] ion-button');
    expect(seta?.getAttribute('aria-label')).toBe('Voltar às avarias');
    expect(seta?.querySelector('ng-icon')?.getAttribute('name')).toBe('lucideArrowLeft');
    expect(el.querySelector('ion-header ion-title')).toBeNull();
    expect(el.textContent).not.toContain('Fechar');
    expect(el.querySelector('ion-content app-marca')).not.toBeNull();
    expect(el.querySelector('ion-content h1')?.textContent).toContain('Entrar');
  });

  it('sem título grande: o switch vem antes do texto, e o título fica só para leitores de ecrã', () => {
    criar(null);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.classList).toContain('fmc-sr-only');
    const segment = el.querySelector('ion-segment')!;
    const texto = el.querySelector('.explicacao')!;
    expect(texto.textContent?.trim()).toBe('Para criar um reporte ou votar precisas de uma conta.');
    expect(segment.compareDocumentPosition(texto) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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

  it('a seta volta às avarias', () => {
    const pagina = criar('/tabs/reportar');
    pagina.voltar();
    expect(navegar).toHaveBeenCalledWith('/tabs/avarias', { animated: false });
  });
});
