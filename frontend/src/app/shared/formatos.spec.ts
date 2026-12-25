import { TestBed } from '@angular/core/testing';

import { IdiomaService } from '../core/idioma.service';

import { fotoParaCartao, haQuantoTempo, normalizar, textoLocal } from './formatos';

describe('formatos', () => {
  it('haQuantoTempo escreve o tempo em português', () => {
    const agora = new Date('2026-12-19T12:00:00Z');
    expect(haQuantoTempo('2026-12-19T11:59:30Z', 'pt-PT', agora)).toBe('agora');
    expect(haQuantoTempo('2026-12-19T09:00:00Z', 'pt-PT', agora)).toBe('há 3 horas');
    expect(haQuantoTempo('2026-12-17T12:00:00Z', 'pt-PT', agora)).toBe('anteontem');
    expect(haQuantoTempo('2026-12-14T12:00:00Z', 'pt-PT', agora)).toBe('há 5 dias');
    expect(haQuantoTempo('2026-12-19T11:59:30Z', 'en-GB', agora)).toBe('now');
    expect(haQuantoTempo('2026-12-19T09:00:00Z', 'fr-FR', agora)).toBe('il y a 3 heures');
  });

  it('textoLocal junta bloco, piso e sala (o piso 0 é o R/C)', () => {
    const { t } = TestBed.inject(IdiomaService);
    expect(textoLocal({ bloco: 'A', piso: 2, sala: 'A.2.1' }, t)).toBe('Bloco A, Piso 2, A.2.1');
    expect(textoLocal({ bloco: 'C', piso: 0 }, t)).toBe('Bloco C, R/C');
  });

  it('fotoParaCartao pede ao Cloudinary uma foto mais pequena', () => {
    const original = 'https://res.cloudinary.com/demo/image/upload/v1/fixmycampus/abc.jpg';
    expect(fotoParaCartao(original)).toBe(
      'https://res.cloudinary.com/demo/image/upload/c_fill,g_auto,w_800,h_1067,q_auto,f_auto/v1/fixmycampus/abc.jpg',
    );
    expect(fotoParaCartao('https://exemplo.pt/foto.jpg')).toBe('https://exemplo.pt/foto.jpg');
  });

  it('normalizar ignora maiúsculas e acentos', () => {
    expect(normalizar('  Em Análise ')).toBe('em analise');
  });
});
