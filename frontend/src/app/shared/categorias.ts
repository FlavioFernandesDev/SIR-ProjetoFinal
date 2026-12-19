import {
  lucideAirVent,
  lucideDoorOpen,
  lucidePlug,
  lucideProjector,
  lucideToilet,
  lucideWifi,
  lucideWrench,
} from '@ng-icons/lucide';

import type { Categoria } from '../core/modelos';

/** Ícone Lucide de cada categoria (nome usado no <ng-icon name="...">). */
export const ICONE_CATEGORIA: Record<Categoria, string> = {
  'Wi-Fi': 'lucideWifi',
  Projetor: 'lucideProjector',
  Tomada: 'lucidePlug',
  'Casa de banho': 'lucideToilet',
  'Ar condicionado': 'lucideAirVent',
  Porta: 'lucideDoorOpen',
  Outro: 'lucideWrench',
};

/** Para registar com provideIcons(...) nos componentes que mostram categorias. */
export const ICONES_CATEGORIAS = {
  lucideAirVent,
  lucideDoorOpen,
  lucidePlug,
  lucideProjector,
  lucideToilet,
  lucideWifi,
  lucideWrench,
};
