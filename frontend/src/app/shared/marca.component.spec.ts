import { TestBed } from '@angular/core/testing';

import { TemaService } from '../core/tema.service';

import { MarcaComponent } from './marca.component';

describe('MarcaComponent', () => {
  beforeEach(() => localStorage.clear());

  it('mostra o nome e troca o logo conforme o tema', () => {
    const fixture = TestBed.createComponent(MarcaComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const logo = () => el.querySelector('img')?.getAttribute('src');

    expect(el.textContent).toContain('FixMyCampus');
    expect(logo()).toBe('assets/logo/logo-azul.png');

    TestBed.inject(TemaService).definir('escuro');
    fixture.detectChanges();
    expect(logo()).toBe('assets/logo/logo-claro.png');

    TestBed.inject(TemaService).definir('sistema');
  });
});
