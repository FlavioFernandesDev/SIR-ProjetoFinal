import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';

import { NotificacoesService } from '../core/notificacoes.service';

import { NotificacoesComponent } from './notificacoes.component';

describe('NotificacoesComponent', () => {
  function criar() {
    const fixture = TestBed.createComponent(NotificacoesComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('sem notificações mostra só o sino, sem contador', () => {
    const el: HTMLElement = criar().nativeElement;
    expect(el.querySelector('.sino')?.getAttribute('aria-label')).toBe('Notificações');
    expect(el.querySelector('.contador')).toBeNull();
  });

  it('tocar numa notificação marca-a como lida, fecha o painel e abre a página da avaria', async () => {
    const fixture = criar();
    const notificacoes = TestBed.inject(NotificacoesService);
    const navegar = vi.spyOn(TestBed.inject(NavController), 'navigateForward').mockResolvedValue(true);
    const data = new Date().toISOString();
    notificacoes.adicionar({ id: 'n1', reporte: 'r7', titulo: 't', estado: 'Em Curso', lida: false, data });
    const popover: HTMLIonPopoverElement = fixture.nativeElement.querySelector('ion-popover');
    const fechar = vi.fn().mockResolvedValue(true);
    popover.dismiss = fechar;
    popover.dispatchEvent(new CustomEvent('ionMount'));
    fixture.detectChanges();
    popover.querySelector<HTMLElement>('ion-item')!.click();
    await vi.waitFor(() => expect(navegar).toHaveBeenCalledWith(['/avarias', 'r7']));
    expect(fechar).toHaveBeenCalled();
    expect(notificacoes.naoLidas()).toBe(0);
  });

  it('a de uma avaria rejeitada de outra pessoa só fica lida: não abre nada, nem as anteriores', () => {
    const fixture = criar();
    const notificacoes = TestBed.inject(NotificacoesService);
    const navegar = vi.spyOn(TestBed.inject(NavController), 'navigateForward').mockResolvedValue(true);
    const base = { reporte: 'r7', titulo: 't', lida: false };
    notificacoes.adicionar({ ...base, id: 'n1', estado: 'Pendente', data: '2026-12-01', podeAbrir: true });
    notificacoes.adicionar({ ...base, id: 'n2', estado: 'Rejeitado', data: '2026-12-02', podeAbrir: false });
    const popover: HTMLIonPopoverElement = fixture.nativeElement.querySelector('ion-popover');
    const fechar = vi.fn().mockResolvedValue(true);
    popover.dismiss = fechar;
    popover.dispatchEvent(new CustomEvent('ionMount'));
    fixture.detectChanges();
    const itens = popover.querySelectorAll<HTMLIonItemElement>('ion-item');
    expect(itens).toHaveLength(2);
    itens.forEach((i) => {
      expect(i.button).toBe(false);
      i.click();
    });
    expect(notificacoes.naoLidas()).toBe(0);
    expect(fechar).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('mostra quantas notificações há por ler (no máximo "9+")', () => {
    const fixture = criar();
    const notificacoes = TestBed.inject(NotificacoesService);
    for (let i = 0; i < 12; i++) {
      notificacoes.adicionar({
        id: String(i),
        reporte: 'r',
        titulo: 't',
        estado: 'Em Curso',
        lida: false,
        data: new Date().toISOString(),
      });
    }
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.contador')?.textContent?.trim()).toBe('9+');
    expect(el.querySelector('.sino')?.getAttribute('aria-label')).toBe('Notificações, 12 por ler');
  });
});
