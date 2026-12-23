import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController } from '@ionic/angular';

import { reporteFalso } from '../../testing/reportes-falsos';
import { ReporteCardComponent } from '../avarias/reporte-card.component';
import { AuthService, CHAVE_SESSAO } from '../core/auth.service';
import type { Reporte } from '../core/modelos';

import { ContadoresComponent } from './contadores.component';
import { GuardarComponent } from './guardar.component';

describe('GuardarComponent', () => {
  let http: HttpTestingController;

  function criar(comSessao: boolean, perfil = 'membro') {
    if (comSessao) {
      const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil };
      localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    }
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  }

  function botao(reporte: Reporte) {
    const fixture = TestBed.createComponent(GuardarComponent);
    fixture.componentRef.setInput('reporte', reporte);
    fixture.detectChanges();
    const elemento: HTMLElement = fixture.nativeElement.querySelector('ion-button');
    return {
      tocar: () => elemento.click(),
      cheio: () => {
        fixture.detectChanges();
        return elemento.classList.contains('guardado');
      },
    };
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('guarda e o marcador fica cheio em todos os cartões da mesma avaria', () => {
    criar(true);
    const lista = botao(reporteFalso({ id: '7', guardado: false }));
    const detalhe = botao(reporteFalso({ id: '7', guardado: false }));
    const outra = botao(reporteFalso({ id: '8', guardado: false }));
    lista.tocar();
    http.expectOne((p) => p.method === 'PUT' && p.url.endsWith('/reportes/7/guardar')).flush({ guardado: true });
    expect([lista.cheio(), detalhe.cheio(), outra.cheio()]).toEqual([true, true, false]);
  });

  it('o número de pessoas que guardaram muda logo ao guardar', async () => {
    criar(true);
    const reporte = reporteFalso({ id: '7', totalGuardados: 4, guardado: false });
    const contadores = TestBed.createComponent(ContadoresComponent);
    contadores.componentRef.setInput('reporte', reporte);
    const total = () => {
      contadores.detectChanges();
      return contadores.nativeElement.querySelector('.guardados').textContent;
    };
    const marcador = botao(reporte);
    expect(total()).toContain('Guardada por 4 pessoas');
    marcador.tocar();
    expect(total()).toContain('Guardada por 5 pessoas');
    // Se a API falhar, volta ao que estava.
    http.expectOne((p) => p.method === 'PUT').flush({}, { status: 500, statusText: 'x' });
    await contadores.whenStable();
    expect(total()).toContain('Guardada por 4 pessoas');
  });

  it('um técnico só vê o ícone cheio no detalhe, sem botão, e nada no cartão', () => {
    criar(true, 'tecnico');
    const [icone, cartao] = [GuardarComponent, ReporteCardComponent].map((componente) => {
      const fixture = TestBed.createComponent<GuardarComponent | ReporteCardComponent>(componente);
      fixture.componentRef.setInput('reporte', reporteFalso());
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    });
    expect(icone.querySelector('ion-button')).toBeNull();
    expect(icone.querySelector('.guardado ng-icon')).not.toBeNull();
    expect(cartao.querySelector('app-guardar')).toBeNull();
    http.expectOne((p) => p.params.get('estado') === 'Em Revisão'); // os técnicos pedem sempre a lista por aprovar
  });

  it('dois toques seguidos só fazem um pedido', () => {
    criar(true);
    const marcador = botao(reporteFalso({ id: '7' }));
    marcador.tocar();
    marcador.tocar();
    http.expectOne((p) => p.method === 'PUT').flush({ guardado: true });
  });

  it('sem sessão abre o login', () => {
    criar(false);
    const navegar = vi.spyOn(TestBed.inject(NavController), 'navigateForward').mockResolvedValue(true);
    botao(reporteFalso({ id: '7' })).tocar();
    expect(navegar).toHaveBeenCalledWith('/login', { queryParams: { voltar: '/', origem: '/' } });
  });

  it('ao terminar a sessão deixa de aparecer como guardada', () => {
    criar(true);
    const marcador = botao(reporteFalso({ id: '7', guardado: true }));
    expect(marcador.cheio()).toBe(true);
    TestBed.inject(AuthService).sair();
    expect(marcador.cheio()).toBe(false);
  });
});
