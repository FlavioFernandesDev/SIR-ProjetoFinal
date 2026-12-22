import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { reporteFalso } from '../../testing/reportes-falsos';
import type { Reporte } from '../core/modelos';

import { ReporteCardComponent } from './reporte-card.component';

describe('ReporteCardComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  function mostrar(reporte: Reporte): HTMLElement {
    const fixture = TestBed.createComponent(ReporteCardComponent);
    fixture.componentRef.setInput('reporte', reporte);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('mostra a foto e os detalhes do reporte', () => {
    const el = mostrar(
      reporteFalso({
        foto: 'https://res.cloudinary.com/demo/image/upload/v1/a.jpg',
        totalVotos: 12,
        estado: 'Em Análise',
      }),
    );
    expect(el.querySelector('img')?.getAttribute('src')).toContain('/upload/c_fill,');
    expect(el.querySelector('.titulo')?.textContent).toContain('Projetor sem cabo HDMI');
    expect(el.querySelector('.descricao')?.textContent).toContain('O cabo HDMI');
    expect(el.querySelector('.categoria')?.textContent).toContain('Projetor');
    expect(el.textContent).toContain('Bloco B, Piso 1, B.1.4');
    expect(el.textContent).toContain('12 pessoas afetadas');
    expect(el.querySelector('.estado')?.getAttribute('data-estado')).toBe('Em Análise');
  });

  it('sem foto mostra o marcador "Sem foto"', () => {
    const el = mostrar(reporteFalso({ foto: undefined }));
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.sem-foto')?.textContent).toContain('Sem foto');
  });

  it('se a foto falhar, troca para o marcador', () => {
    const fixture = TestBed.createComponent(ReporteCardComponent);
    fixture.componentRef.setInput('reporte', reporteFalso({ foto: 'https://exemplo.pt/partida.jpg' }));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.querySelector('.sem-foto')).not.toBeNull();
  });

  it('abre a página da avaria', () => {
    const el = mostrar(reporteFalso({ id: '42' }));
    expect(el.querySelector<HTMLIonCardElement>('ion-card')?.href).toBe('/avarias/42');
  });

  it('escreve "1 pessoa afetada" no singular', () => {
    expect(mostrar(reporteFalso({ totalVotos: 1 })).textContent).toContain('1 pessoa afetada');
  });
});
