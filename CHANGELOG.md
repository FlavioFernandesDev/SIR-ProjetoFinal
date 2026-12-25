# Changelog

Todas as alterações relevantes do FixMyCampus. Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-PT/1.1.0/); versionamento [SemVer](https://semver.org/lang/pt/).

## [1.0.0] — 2026-12-25

Protótipo funcional completo para avaliação.

### Adicionado

- Gestão dinâmica de categorias, blocos, pisos e salas (modelo `Campus` e ecrã de gestão para técnicos).
- Verificação automática de reportes com IA (OpenRouter), com flags visíveis aos técnicos e fallback para decisão humana.
- Notificações persistentes e entrega em tempo real por Socket.IO; marcar como lidas e abrir o reporte.
- Estados `Em Curso`, `Resolvido` e `Rejeitado`, transições validadas, histórico e possibilidade de voltar atrás com motivo.
- Ecrãs completos de avarias, reporte com foto, detalhe, perfil, definições, guardados, os meus reportes e painel do técnico.
- Tema claro/escuro editável, idiomas português/inglês/francês e layout desktop.
- Docker Compose para arrancar frontend e backend em conjunto.
- Dados de demonstração (`npm run seed`) e testes associados.
- Documentação organizada em `docs/`, templates de issues/PRs, `CONTRIBUTING.md`, `CHANGELOG.md` e CI no GitHub Actions.
- Guia de testes, limitações conhecidas e formulário de feedback.

### Alterado

- README reescrito com o protótipo, arquitetura, contas de demonstração e instruções atualizadas.
- API documentada em Swagger/OpenAPI com todas as rotas e regras.
- Frontend passa a chamar a API diretamente, sem proxy de desenvolvimento.
- Autenticação opcional nas rotas públicas para devolver `jaVotei`, `meu` e `guardado`.

### Corrigido

- Voto escondido nos reportes do próprio autor.
- Histórico apresentado do estado mais recente para o mais antigo.
- Layout dos cartões em telemóvel e fotos na vertical.
- Formatação Prettier, orçamento de estilos e avisos de build.

## [0.4.0] — 2026-12-23

### Adicionado

- Interface completa (Angular/Ionic): tabs, cabeçalho, modo escuro, notificações, definições, perfil, edição de perfil e palavra-passe.
- Aprovação/rejeição de reportes e mudança de estados em lote para técnicos.
- Guardados, contagem de votos/guardados e filtros por estado/categoria.
- Testes unitários Vitest e primeiro teste E2E Playwright.

## [0.3.0] — 2026-12-14

### Adicionado

- Votos «Também me afeta» com operação atómica e deteção de reportes semelhantes.
- Mudança de estados com histórico e permissões de técnico.
- Integração do frontend com a API (avarias, reportar, detalhe, login).
- Dados de demonstração iniciais e testes de votos/estados.

## [0.2.0] — 2026-12-09

### Adicionado

- Estrutura do backend (Express + MongoDB Atlas), health check e tratamento de erros.
- Autenticação e gestão de utilizadores (JWT, bcrypt, perfis membro/técnico).
- API de reportes com filtros, ordenação, paginação, Swagger e reportes anónimos.
- Upload de fotos para Cloudinary com validação de tipo e tamanho.
- CORS, configuração de deploy e decisões da Fase 2 registadas no README.

## [0.1.0] — 2026-11-09

### Adicionado

- Formação do grupo, tema submetido e repositório criado.
- Inquérito inicial a 19 membros da comunidade académica.
- Pitch da Fase 1 (v1 a v3), mockup navegável e guiões de contacto com stakeholders.
