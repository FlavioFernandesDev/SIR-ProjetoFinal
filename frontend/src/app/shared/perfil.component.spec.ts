import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';

import { CHAVE_SESSAO } from '../core/auth.service';

import { PerfilComponent } from './perfil.component';

describe('PerfilComponent', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  function criar(): HTMLElement {
    const fixture = TestBed.createComponent(PerfilComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('sem sessão mostra o botão de entrar, que abre o login', () => {
    const navegar = vi.spyOn(TestBed.inject(NavController), 'navigateForward').mockResolvedValue(true);
    const el = criar();
    expect(el.querySelector('ion-avatar')).toBeNull();
    el.querySelector<HTMLElement>('ion-button[aria-label="Entrar"]')!.click();
    expect(navegar).toHaveBeenCalledWith('/login', { queryParams: { voltar: '/', origem: '/' } });
  });

  it('com sessão mostra a foto, que abre o perfil', () => {
    const utilizador = { id: '1', nome: 'Ana', email: 'ana@ipvc.pt', perfil: 'membro' };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
    const navegar = vi.spyOn(TestBed.inject(NavController), 'navigateForward').mockResolvedValue(true);
    const el = criar();
    expect(el.querySelector('ion-button[aria-label="Entrar"]')).toBeNull();
    expect(el.querySelector('ion-avatar img')).not.toBeNull();
    el.querySelector<HTMLElement>('ion-button[aria-label="Perfil de Ana"]')!.click();
    expect(navegar).toHaveBeenCalledWith('/perfil');
  });
});
