import { HttpErrorResponse } from '@angular/common/http';

/** Mensagem para mostrar ao utilizador a partir de um erro da API ({ "erro": "..." }). */
export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    if (erro.status === 0) return 'Sem ligação ao servidor. Verifica a internet e tenta outra vez.';
    const mensagem = (erro.error as { erro?: unknown } | null)?.erro;
    if (typeof mensagem === 'string' && mensagem) return mensagem;
    if (erro.status === 401) return 'A sessão terminou. Entra outra vez.';
  }
  return 'Algo correu mal. Tenta outra vez.';
}
