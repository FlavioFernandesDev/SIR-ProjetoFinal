import { signal, type FactoryProvider } from '@angular/core';

import { CampusService } from '../app/core/campus.service';
import { BLOCOS_INICIAIS, CATEGORIAS_INICIAIS, PISOS_INICIAIS, type Sala } from '../app/core/modelos';

/** O campus com os valores iniciais e sem pedidos à API. Os testes do próprio serviço usam o verdadeiro. */
export const campusFalso: FactoryProvider = {
  provide: CampusService,
  useFactory: () => ({
    categorias: signal(CATEGORIAS_INICIAIS.map((c) => c.nome)),
    blocos: signal(BLOCOS_INICIAIS),
    pisos: signal(PISOS_INICIAIS),
    salas: signal<Sala[]>([]),
    icone: () => 'lucideWrench',
    atualizar: () => undefined,
  }),
};
