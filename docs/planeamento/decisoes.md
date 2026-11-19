# Decisões do projeto

Registo resumido das decisões mais relevantes, no formato «contexto → decisão → consequência».

## D1 — PWA mobile-first em vez de app nativa

**Contexto:** o enunciado valoriza uma aplicação acessível por URL, sem instalação, e o inquérito mostrou uso sobretudo no telemóvel.
**Decisão:** aplicação web progressiva (Ionic + Angular), instalável e responsiva, com versão desktop.
**Consequência:** um único código para telemóvel e computador; sem publicação em lojas de aplicações.

## D2 — Backend Node.js + Express e MongoDB Atlas

**Contexto:** requisitos técnicos do enunciado e experiência da equipa.
**Decisão:** API REST em Express 5, Mongoose e MongoDB Atlas; testes com `node:test`, `supertest` e `mongodb-memory-server`.
**Consequência:** desenvolvimento rápido, base de dados gerida sem servidor próprio; testes isolados da base real.

## D3 — Autenticação JWT com perfis `membro` e `tecnico`

**Decisão:** registo/login com JWT e bcrypt; perfil de técnico atribuído por um técnico existente ou pelo script `criar-tecnico`.
**Consequência:** API stateless; o frontend guarda o token e um interceptor acrescenta o cabeçalho `Authorization`.

## D4 — Reportes anónimos na API pública

**Decisão:** a lista e o detalhe não expõem o autor; só o próprio (em `/meus`) e os técnicos veem a autoria; no histórico, o nome do técnico só é mostrado a técnicos.
**Consequência:** mais privacidade e alinhamento com o pitch; o frontend usa `meu` e `jaVotei` para adaptar botões.

## D5 — Fotos no Cloudinary

**Contexto:** o disco do Render é efémero.
**Decisão:** upload para o Cloudinary a partir do backend; a base de dados guarda apenas URL e id público; limite de 5 MB e validação do tipo real (JPG/PNG/WebP).
**Consequência:** as imagens sobrevivem a deploys; sem chaves do Cloudinary os pedidos com foto respondem 503 e os restantes funcionam.

## D6 — Votos como botão «Também me afeta» e deteção de duplicados

**Decisão:** um voto por utilizador, alternável, com operação atómica; o autor começa com o seu voto e não o pode retirar; antes de criar, o frontend procura reportes abertos no mesmo local/categoria e sugere votar.
**Consequência:** menos duplicados e priorização pela comunidade; não se vota em reportes resolvidos.

## D7 — Estados com transições explícitas e histórico

**Decisão:** `Em Revisão → Pendente/Rejeitado`, `Pendente → Em Curso/Rejeitado`, `Em Curso → Resolvido/Pendente`, `Resolvido → Em Curso`, `Rejeitado → Em Revisão`. Voltar atrás exige motivo. Cada mudança fica no histórico.
**Consequência:** regras previsíveis e auditáveis; qualquer salto inválido devolve 400.

## D8 — Verificação automática com IA tolerante a falhas

**Decisão:** ao criar, o reporte é verificado por um modelo com visão via OpenRouter. Sem suspeitas fica `Pendente`; com suspeitas ou em caso de erro/timeout (15 s) fica `Em Revisão` com flags para técnicos.
**Consequência:** a IA acelera a triagem mas nunca rejeita sozinha; o sistema continua funcional sem chave.

## D9 — Notificações persistentes + Socket.IO

**Decisão:** as notificações são guardadas na base de dados e entregues em tempo real por Socket.IO a salas por utilizador; autor e quem guardou o reporte são notificados uma única vez.
**Consequência:** quem está offline vê a notificação ao voltar; o requisito de comunicação em tempo real fica cumprido.

## D10 — Gestão dinâmica do campus

**Decisão:** categorias, blocos, pisos e salas são configuráveis por técnicos num documento único (`Campus`), com valores iniciais e `optimisticConcurrency`.
**Consequência:** a aplicação adapta-se à escola sem alterações de código.

## D11 — Dados de demonstração isolados

**Decisão:** `npm run seed` cria contas `@demo.fixmycampus.test` e 15 reportes realistas; só apaga e recria esses dados e não corre com `NODE_ENV=production`.
**Consequência:** demonstrações e desenvolvimento do frontend sem risco para dados reais.

## D12 — Qualidade: CI, testes e revisão cruzada

**Decisão:** branch por issue (`feature/<n>-<nome>`), PRs para `dev`, revisão por outro elemento, Conventional Commits, CI obrigatória (testes backend, lint, build, testes unitários e E2E) e merge de `dev` para `master` no fim de cada sprint.
**Consequência:** histórico rastreável, alterações pequenas e regressões detetadas cedo.

## D13 — Adiadas para trabalho futuro

OAuth (Google/GitHub), planta interativa da escola, notificações por email e recuperação de palavra-passe ficaram registados como issues de melhoria contínua, por não serem necessários ao núcleo pedido no enunciado.
