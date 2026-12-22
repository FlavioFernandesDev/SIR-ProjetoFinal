import { TestBed } from '@angular/core/testing';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  it('tem o logo à esquerda e as notificações e o perfil à direita', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('ion-title app-marca')?.textContent).toContain('FixMyCampus');
    expect(el.querySelector('ion-buttons[slot="end"] app-notificacoes + app-perfil')).not.toBeNull();
  });
});
