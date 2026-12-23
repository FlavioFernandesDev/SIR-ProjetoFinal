import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
  PreloadAllModules,
} from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { authInterceptor } from './app/core/auth.interceptor';
import { provideIdiomas } from './app/core/idioma.service';
import { TemaService } from './app/core/tema.service';
import { transicaoPaginas } from './app/core/transicao';

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    // 'md' em todas as plataformas: o mesmo aspeto no iPhone, no Android e no desktop.
    provideIonicAngular({ mode: 'md', navAnimation: transicaoPaginas }),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideIdiomas(),
    // Cria o TemaService logo no arranque para seguir o modo do sistema.
    provideAppInitializer(() => {
      inject(TemaService);
    }),
  ],
});
