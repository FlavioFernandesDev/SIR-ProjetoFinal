import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../environments/environment';

import { AuthService } from './auth.service';

/**
 * Junta o token aos pedidos à nossa API. Se a API responder 401 a um pedido com token,
 * a sessão expirou: termina-se a sessão para a app voltar a pedir para entrar.
 */
export const authInterceptor: HttpInterceptorFn = (pedido, seguinte) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const paraApi = pedido.url.startsWith(environment.apiUrl);

  if (!token || !paraApi) return seguinte(pedido);

  return seguinte(pedido.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((erro: unknown) => {
      if (erro instanceof HttpErrorResponse && erro.status === 401) auth.sair();
      return throwError(() => erro);
    }),
  );
};
