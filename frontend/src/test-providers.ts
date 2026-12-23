import { provideIdiomas } from './app/core/idioma.service';
import { campusFalso } from './testing/campus-falso';

/** Providers de todos os testes: os textos aparecem em português, como na app. */
export default [provideIdiomas(), campusFalso];
