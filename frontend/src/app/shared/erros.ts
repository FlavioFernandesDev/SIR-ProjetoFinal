import { HttpErrorResponse } from '@angular/common/http';

import type { Traduzir } from '../core/idioma.service';

/** A API responde sempre em português: mensagens que o utilizador pode ver e a sua tradução. */
const MENSAGENS_API: Record<string, string> = {
  'Email ou palavra-passe incorretos': 'erros.credenciais',
  'A palavra-passe atual está incorreta': 'erros.passwordAtual',
  'Já existe uma conta com este email': 'erros.emailUsado',
  'Sessão inválida ou expirada': 'erros.sessao',
  'Tem de iniciar sessão': 'erros.sessao',
  'O autor já conta como afetado e não pode votar no próprio reporte': 'erros.votoProprio',
  'Não é possível votar num reporte resolvido': 'erros.votoResolvido',
  'O estado do reporte mudou entretanto. Atualize e tente novamente': 'erros.estadoMudou',
  'Reporte não encontrado': 'erros.reporteNaoEncontrado',
  'A foto tem de ser JPG, PNG ou WebP': 'reportar.fotoTipo',
  'A foto não pode ter mais de 5 MB': 'reportar.fotoTamanho',
  'O ficheiro enviado não é uma imagem JPG, PNG ou WebP válida': 'erros.fotoInvalida',
  'Não foi possível guardar a foto. Tente novamente': 'erros.fotoFalhou',
  'O envio de fotos não está configurado no servidor': 'erros.fotoIndisponivel',
  'Esta opção já existe': 'erros.opcaoRepetida',
  'Esta opção já não existe': 'erros.opcoesMudaram',
  'As opções mudaram entretanto. Atualize e tente novamente': 'erros.opcoesMudaram',
  'Tem de ficar pelo menos uma opção': 'erros.ultimaOpcao',
  'Erro interno do servidor': 'erros.generico',
};

/** Mensagem para mostrar ao utilizador a partir de um erro da API ({ "erro": "..." }). */
export function mensagemDeErro(erro: unknown, t: Traduzir): string {
  if (erro instanceof HttpErrorResponse) {
    if (erro.status === 0) return t('erros.semLigacao');
    const mensagem = (erro.error as { erro?: unknown } | null)?.erro;
    if (typeof mensagem === 'string' && mensagem) {
      const chave = MENSAGENS_API[mensagem];
      if (/^O reporte já está |^Não é possível passar de /.test(mensagem)) return t('erros.estadoMudou');
      if (/^(A categoria|O bloco|O piso) tem de ser um/.test(mensagem)) return t('erros.opcoesMudaram');
      return chave ? t(chave) : mensagem;
    }
    if (erro.status === 401) return t('erros.sessao');
  }
  return t('erros.generico');
}
