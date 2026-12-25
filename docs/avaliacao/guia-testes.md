# Guia de teste do protótipo

Guia curto para avaliar o FixMyCampus (Fase 3 e Fase 4). Não é preciso instalar nada: basta um browser ou telemóvel com internet.

- **Aplicação:** <https://fixmycampus.siano.me>
- **Documentação da API:** <https://fixmycampus.siano.me/api-docs>

## Contas de demonstração

| Perfil | Email | Palavra-passe | Pode fazer |
|---|---|---|---|
| Membro | `test@gmail.com` | `12345678` | Reportar, votar, guardar, receber notificações |
| Técnico | `admin@gmail.com` | `12345678` | Aprovar/rejeitar, mudar estados, gerir campus |

As contas são partilhadas por todos os avaliadores: **não alteres a palavra-passe nem o perfil**. Podes criar também uma conta nova com um email teu.

## Percurso sugerido (15–20 minutos)

1. **Explorar sem conta** — abrir a aplicação e confirmar que a lista de avarias é pública, com pesquisa, filtros por categoria/estado e ordenação.
2. **Entrar como membro** (`test@gmail.com`) e abrir o detalhe de uma avaria. Ver o estado, o histórico e votar em «Também me afeta».
3. **Reportar uma avaria** — escolher categoria, título, bloco e piso (descrição, sala e foto são opcionais). Confirmar o aviso de duplicados quando existir.
4. **Acompanhar** — voltar à lista, confirmar que o reporte aparece e que o botão de votar não aparece nos reportes do próprio utilizador.
5. **Guardar** uma avaria e abrir «Definições → Guardados».
6. **Entrar como técnico** (noutro browser ou janela anónima, `admin@gmail.com`):
   - aprovar ou rejeitar reportes `Em Revisão`;
   - mudar o estado de um reporte do membro para `Em Curso` e depois `Resolvido` (experimentar voltar atrás com motivo);
   - confirmar que o membro recebe a notificação **sem recarregar a página** (Socket.IO);
   - experimentar a gestão de categorias, blocos, pisos e salas.
7. **Definições** — testar tema claro/escuro e idiomas (português, inglês, francês). Redimensionar para desktop e telemóvel.

## O que observar

- Clareza do fluxo reportar → votar → acompanhar.
- Facilidade em perceber os estados e o histórico.
- Comportamento em telemóvel e em computador.
- Notificações em tempo real e gestão de reportes pelo técnico.
- Dificuldades, erros ou sugestões (registar no [formulário de feedback](formulario-feedback.md)).

## Perguntas no fim

1. De 1 a 5, quão fácil foi usar a aplicação?
2. O que foi mais confuso ou demorou mais a perceber?
3. Usarias a aplicação para reportar uma avaria? Porquê?
4. O que acrescentarias ou retirarias?
5. Encontraste algum erro ou comportamento inesperado?

## Limitações conhecidas

Consultar [`limitacoes-conhecidas.md`](limitacoes-conhecidas.md) antes de reportar problemas. É normal que a primeira verificação de um reporte com IA demore alguns segundos; se a IA falhar ou demorar mais de 15 segundos, o reporte fica `Em Revisão` para um técnico decidir.
