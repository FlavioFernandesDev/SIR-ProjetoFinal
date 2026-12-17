import {
  lucideAirVent,
  lucideDoorOpen,
  lucidePlug,
  lucideProjector,
  lucideToilet,
  lucideWifi,
  lucideWrench,
} from '@ng-icons/lucide';

/** Nome Lucide (usado no <ng-icon name="...">) de cada `icone` que a API dá às categorias. */
export const ICONES_POR_CHAVE: Partial<Record<string, string>> = {
  wifi: 'lucideWifi',
  projetor: 'lucideProjector',
  tomada: 'lucidePlug',
  wc: 'lucideToilet',
  ar: 'lucideAirVent',
  porta: 'lucideDoorOpen',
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
