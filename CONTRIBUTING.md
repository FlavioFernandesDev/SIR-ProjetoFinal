# Como contribuir

Guia de trabalho da equipa G07 (FixMyCampus). Aplica-se a todos os elementos e a contribuições externas.

## Fluxo de trabalho

```text
Issue criada e atribuída
        ↓
Branch a partir de dev (feature/<n>-<nome> ou fix/<n>-<nome>)
        ↓
Commits pequenos e testes
        ↓
Pull Request para dev (com Closes #<n>)
        ↓
CI verde + revisão de outro elemento
        ↓
Merge na dev
        ↓
No fim do sprint: PR dev → master
```

- **`master`** tem sempre a versão estável e publicável; só recebe merges de `dev` no fim de cada sprint.
- **`dev`** é a branch de integração; recebe PRs das branches de funcionalidade.
- Uma branch por issue, com nome descritivo: `feature/12-guia-testes`, `fix/33-voto-proprio`, `docs/11-evidencias`, `chore/35-ci`.
- O PR deve referenciar a issue (`Closes #12` fecha automaticamente quando entra em `master`; se for para `dev`, fechar a issue após o merge ou usar `Refs #12` quando é trabalho contínuo).
- Alterações relevantes pedem revisão de pelo menos outro elemento antes do merge. O autor não faz merge do próprio PR sem revisão.
- Cada PR deve passar a CI (`.github/workflows/ci.yml`): testes do backend, lint, build, testes unitários e E2E do frontend.

## Commits

Usar **Conventional Commits**, em português, com âmbito quando útil:

```text
feat(auth): adicionar login com JWT
feat(reportes): permitir votar «Também me afeta»
fix(fotos): validar o tipo real da imagem
test(votos): cobrir retirar voto e voto repetido
docs(api): documentar rota de guardados
refactor(erros): centralizar respostas de erro
chore(docker): configurar ambiente local
ci: executar testes em pull requests
```

- Mensagens no imperativo e com o foco no que muda.
- Commits pequenos, um assunto por commit.
- Não deixar ficheiros de configuração pessoal nem segredos (`.env`, chaves, tokens).

## Issues, labels e milestones

- Uma issue por tarefa, com contexto, tarefas e critérios de conclusão.
- Dividir funcionalidades grandes em issues mais pequenas (evitar épicos vagos).
- **Labels:** `backend`, `frontend`, `infra`, `tempo-real`, `comunidade`, `documentation`, `bug`, `enhancement`, `prioridade: alta`, `prioridade: média`, `permanente`.
- **Milestones:** `Sprint 1`, `Sprint 2` e `Sprint 3` da Fase 2.
- **Projeto:** quadro Kanban «FixMyCampus», com estados Backlog → A fazer → Em curso → Em revisão → Feito.
- Issues concluídas são fechadas depois de o PR estar em `master` (ou em `dev`, quando não há release pendente).

## Antes de abrir um PR

```bash
# Backend
cd backend && npm test

# Frontend
cd frontend && npm run lint && npm run test:unit && npm run build && npm run test:e2e
```

- Atualizar README, Swagger (`backend/src/docs/openapi.js`) ou `docs/` quando a alteração o justificar.
- Confirmar que não há segredos no diff.
- Testar o fluxo principal em telemóvel e em computador, quando aplicável.

## Estrutura da documentação

- `README.md` — apresentação, utilização, arquitetura e instruções de execução.
- `backend/README.md` — regras detalhadas da API.
- `docs/` — enunciado, arquitetura, planeamento, decisões, evidências, avaliação, apresentações e utilização de IA.
- `CHANGELOG.md` — histórico de versões.
