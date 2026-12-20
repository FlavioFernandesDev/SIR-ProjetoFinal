import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController } from '@ionic/angular';

import { semNotificacoes } from '../../testing/notificacoes-falsas';
import { CHAVE_SESSAO } from '../core/auth.service';
import { PesquisaService } from '../core/pesquisa.service';

import { BarraComponent } from './barra.component';

describe('BarraComponent', () => {
  function criar(comSessao: boolean, perfil = 'membro') {
    localStorage.clear();
    if (comSessao) {
      const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil };
      localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    }
    TestBed.configureTestingModule({ providers: [provideRouter([]), semNotificacoes] });
    const fixture = TestBed.createComponent(BarraComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }
  const ligacoes = (el: HTMLElement) => [...el.querySelectorAll('nav a')].map((a) => a.textContent?.trim());

  afterEach(() => localStorage.clear());

  it('sem sessão mostra as avarias e o botão para entrar', () => {
    const el = criar(false);
    expect(ligacoes(el)).toEqual(['Avarias']);
    expect(el.querySelector('.entrar')?.textContent).toContain('Entrar');
    expect(el.querySelector('#menu-conta')).toBeNull();
  });

  it('com sessão junta os meus reportes, os guardados e o menu da conta', () => {
    const el = criar(true);
    expect(ligacoes(el)).toEqual(['Avarias', 'Meus reportes', 'Guardados']);
    expect(el.querySelector('#menu-conta')).not.toBeNull();
    expect(el.querySelector('.entrar')).toBeNull();
  });

  it('um técnico tem Aprovar em vez dos seus reportes e não tem o botão Reportar', () => {
    const el = criar(true, 'tecnico');
    expect(ligacoes(el)).toEqual(['Aprovar', 'Avarias']);
    expect(el.querySelector('.reportar')).toBeNull();
  });

  it('Enter na pesquisa abre as avarias com o que se escreveu', () => {
    const el = criar(false);
    const ir = vi.spyOn(TestBed.inject(NavController), 'navigateRoot').mockResolvedValue(true);
    const campo = document.createElement('input');
    el.querySelector('ion-searchbar')?.append(campo);
    campo.value = 'projetor';
    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(TestBed.inject(PesquisaService).termo()).toBe('projetor');
    expect(ir).toHaveBeenCalledWith('/tabs/avarias');
  });
});
