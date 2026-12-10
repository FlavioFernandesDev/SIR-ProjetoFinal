import {
  Injectable,
  computed,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
  signal,
  type EnvironmentProviders,
} from '@angular/core';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';

import { en } from '../i18n/en';
import { fr } from '../i18n/fr';
import { pt } from '../i18n/pt';

export type Idioma = 'pt' | 'en' | 'fr';
/** Traduz uma chave de src/app/i18n (ex.: t('comum.voltar')). */
export type Traduzir = (chave: string, valores?: Record<string, unknown>) => string;

export const CHAVE_IDIOMA = 'fmc-idioma';
/** Cada idioma aparece escrito na própria língua, para se encontrar mesmo sem perceber o atual. */
export const IDIOMAS: readonly { codigo: Idioma; nome: string }[] = [
  { codigo: 'pt', nome: 'Português' },
  { codigo: 'en', nome: 'English' },
  { codigo: 'fr', nome: 'Français' },
];
const LOCALE: Record<Idioma, string> = { pt: 'pt-PT', en: 'en-GB', fr: 'fr-FR' };

/**
 * Idioma da app (português por omissão). Os textos estão em src/app/i18n e vão no build, por isso
 * trocar é imediato e funciona offline. Nos templates usa-se `{{ 'chave' | translate }}`; no código, `t()`.
 */
@Injectable({ providedIn: 'root' })
export class IdiomaService {
  private readonly translate = inject(TranslateService);

  readonly idioma = signal<Idioma>(lerIdiomaGuardado());
  /** Para datas, plurais e listas (Intl). */
  readonly locale = computed(() => LOCALE[this.idioma()]);

  constructor() {
    this.translate.setTranslation('pt', pt);
    this.translate.setTranslation('en', en);
    this.translate.setTranslation('fr', fr);
    this.aplicar(this.idioma());
  }

  definir(idioma: Idioma): void {
    this.aplicar(idioma);
    this.idioma.set(idioma);
    try {
      localStorage.setItem(CHAVE_IDIOMA, idioma);
    } catch {
      // Sem localStorage (modo privado): a escolha só dura esta sessão.
    }
  }

  /** Dentro de um computed() volta a calcular quando o idioma muda. */
  readonly t: Traduzir = (chave, valores) => {
    this.idioma();
    return this.translate.instant(chave, valores);
  };

  /** As categorias iniciais têm tradução; as que os técnicos criam aparecem como foram escritas. */
  categoria(nome: string): string {
    const chave = `categorias.${nome}`;
    const texto = this.t(chave);
    return texto === chave ? nome : texto;
  }

  /** Escolhe entre `chave.one` e `chave.other` segundo as regras do idioma. */
  plural(chave: string, n: number): string {
    const forma = new Intl.PluralRules(this.locale()).select(n) === 'one' ? 'one' : 'other';
    return this.t(`${chave}.${forma}`, { n });
  }

  /** "a, b e c" */
  lista(partes: string[]): string {
    return new Intl.ListFormat(this.locale(), { type: 'conjunction' }).format(partes);
  }

  private aplicar(idioma: Idioma): void {
    this.translate.use(idioma);
    document.documentElement.lang = idioma;
  }
}

/** Regista as traduções e carrega o idioma guardado antes de a app aparecer. */
export function provideIdiomas(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideTranslateService({ fallbackLang: 'pt' }),
    provideAppInitializer(() => {
      inject(IdiomaService);
    }),
  ]);
}

function lerIdiomaGuardado(): Idioma {
  try {
    const valor = localStorage.getItem(CHAVE_IDIOMA);
    return IDIOMAS.find(({ codigo }) => codigo === valor)?.codigo ?? 'pt';
  } catch {
    return 'pt';
  }
}
