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

  function criar(voltar: string | null, origem?: string) {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: convertToParamMap({ ...(voltar && { voltar }), ...(origem && { origem }) }) },
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    navegar = vi.spyOn(TestBed.inject(NavController), 'navigateRoot').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    return fixture.componentInstance as unknown as {
      form: { setValue(v: unknown): void; patchValue(v: unknown): void; valid: boolean };
      enviar(): Promise<void>;
      voltar(): void;
      mudarModo(modo: string): void;
    };
  }

  it('tem só a seta para voltar no topo, e o logo e o título no conteúdo', () => {
    criar(null);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const seta = el.querySelector('ion-header ion-buttons[slot="start"] ion-button');
    expect(seta?.getAttribute('aria-label')).toBe('Voltar');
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
    pagina.form.setValue({ nome: '', email: 'ana@ipvc.pt', password: 'segredo123', confirmar: '' });
    const envio = pagina.enviar();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush({
      token: 't',
      utilizador: { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' },
    });
    await envio;
    expect(navegar).toHaveBeenCalledWith('/tabs/reportar', { animated: true, animationDirection: 'back' });
  });

  it('ao criar conta a confirmação tem de ser igual à palavra-passe', async () => {
    const pagina = criar(null);
    pagina.mudarModo('registo');
    pagina.form.setValue({ nome: 'Ana', email: 'ana@ipvc.pt', password: 'segredo123', confirmar: 'segredo124' });
    await pagina.enviar();
    http.expectNone(`${environment.apiUrl}/auth/registo`);

    pagina.form.patchValue({ confirmar: 'segredo123' });
    expect(pagina.form.valid).toBe(true);
    pagina.form.patchValue({ password: 'outra12345' }); // mudar a primeira volta a comparar
    expect(pagina.form.valid).toBe(false);

    pagina.form.patchValue({ confirmar: 'outra12345' });
    const envio = pagina.enviar();
    const pedido = http.expectOne(`${environment.apiUrl}/auth/registo`);
    expect(pedido.request.body).toEqual({ nome: 'Ana', email: 'ana@ipvc.pt', password: 'outra12345' });
    pedido.flush({ token: 't', utilizador: { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' } });
    await envio;
  });

  it('a confirmação só aparece ao criar conta e não bloqueia o entrar', () => {
    criar(null);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const pagina = fixture.componentInstance as unknown as ReturnType<typeof criar>;
    const inerte = (modo: string) => el.querySelector(`#login-${modo} form`)?.hasAttribute('inert');
    expect(el.querySelector('#login-entrar ion-input[formControlName="confirmar"]')).toBeNull();
    expect(el.querySelector('#login-registo ion-input[formControlName="confirmar"]')).not.toBeNull();
    expect([inerte('entrar'), inerte('registo')]).toEqual([false, true]);
    pagina.mudarModo('registo');
    fixture.detectChanges();
    expect([inerte('entrar'), inerte('registo')]).toEqual([true, false]);
    pagina.mudarModo('entrar');
    fixture.detectChanges();
    expect([inerte('entrar'), inerte('registo')]).toEqual([false, true]);
    pagina.form.patchValue({ email: 'ana@ipvc.pt', password: 'segredo123' });
    expect(pagina.form.valid).toBe(true);
  });

  it('a ajuda da palavra-passe só aparece depois de tocar no campo', () => {
    criar(null);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const pagina = fixture.componentInstance as unknown as ReturnType<typeof criar>;
    const campo = (): HTMLElement & { helperText?: string } =>
      fixture.nativeElement.querySelector('#login-registo ion-input[formControlName="password"]');
    pagina.mudarModo('registo');
    fixture.detectChanges();
    expect(campo().helperText).toBe('');
    campo().dispatchEvent(new CustomEvent('ionFocus'));
    fixture.detectChanges();
    expect(campo().helperText).toBe('Pelo menos 8 caracteres.');
  });

  it('a seta volta à página de onde se veio', () => {
    const pagina = criar('/tabs/reportar', '/tabs/definicoes');
    pagina.voltar();
    expect(navegar).toHaveBeenCalledWith('/tabs/definicoes', { animated: true, animationDirection: 'back' });
  });

  it('sem página de origem a seta volta às avarias', () => {
    const pagina = criar('/tabs/reportar');
    pagina.voltar();
    expect(navegar).toHaveBeenCalledWith('/tabs/avarias', { animated: true, animationDirection: 'back' });
  });
});
