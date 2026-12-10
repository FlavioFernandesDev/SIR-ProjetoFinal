import type { Reporte } from '../app/core/modelos';

/** Cria um reporte para os testes; só é preciso indicar o que interessa ao teste. */
export function reporteFalso(dados: Partial<Reporte> = {}): Reporte {
  return {
    id: '1',
    titulo: 'Projetor sem cabo HDMI',
    descricao: 'O cabo HDMI da sala desapareceu.',
    local: { bloco: 'B', piso: 1, sala: 'B.1.4' },
    categoria: 'Projetor',
    estado: 'Pendente',
    totalVotos: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...dados,
  };
}
