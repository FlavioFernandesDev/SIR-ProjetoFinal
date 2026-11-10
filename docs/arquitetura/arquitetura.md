# Arquitetura

O FixMyCampus é uma aplicação web (PWA) mobile-first para reportar avarias no campus, votar nas que também afetam cada pessoa e acompanhar a sua resolução. O sistema está dividido num **frontend Angular/Ionic** e numa **API REST Node.js/Express** com **MongoDB Atlas**, complementados por **Cloudinary** (fotos), **OpenRouter** (verificação automática de reportes) e **Socket.IO** (notificações em tempo real).

```mermaid
flowchart LR
    U["Browser / Telemóvel"] --> F["Frontend<br/>Ionic + Angular"]
    F -->|"REST, JSON e JWT"| B["Backend<br/>Node.js + Express"]
    B -.->|"Socket.IO: notificações"| F
    B --> M[("MongoDB Atlas")]
    B -->|"fotos"| C["Cloudinary"]
    B -->|"verificação dos reportes"| O["OpenRouter (IA)"]
```

## Componentes

| Componente | Tecnologia | Responsabilidade |
|---|---|---|
| Frontend | Ionic 9, Angular 22, TypeScript | Ecrãs, navegação, internacionalização (pt/en/fr), tema claro/escuro, PWA |
| API | Node.js, Express 5 | Autenticação, regras de negócio, validação, permissões e documentação OpenAPI |
| Base de dados | MongoDB Atlas + Mongoose | Utilizadores, reportes, notificações e opções do campus |
| Tempo real | Socket.IO | Entrega imediata das notificações de mudança de estado |
| Fotografias | Cloudinary | Armazenamento das imagens; a base de dados guarda apenas o URL e o id público |
| Verificação | OpenRouter (modelo com visão) | Sinaliza reportes potencialmente falsos, impróprios ou com dados incorretos |
| Deploy | Render (API) + alojamento web (frontend) | Aplicação disponível em <https://fixmycampus.siano.me> |

## Organização do código

```text
backend/
├── index.js            arranque do servidor, base de dados e Socket.IO
├── scripts/            criação de técnico e dados de demonstração
└── src/
    ├── routes/         endereços da API e permissões
    ├── controllers/    lógica de cada pedido
    ├── models/         User, Reporte, Notificacao e Campus
    ├── middleware/     autenticação, upload e tratamento de erros
    ├── config/         MongoDB, Cloudinary, Socket.IO e IA
    ├── utils/          erros, tokens e notificações
    └── docs/           especificação OpenAPI

frontend/
├── e2e/                testes Playwright
└── src/app/
    ├── avarias/  detalhe/  reportar/  aprovar/       ecrãs principais
    ├── login/  perfil/  definicoes/                  conta e opções
    ├── core/           serviços, guards, interceptor e modelos
    ├── shared/         componentes reutilizados
    └── i18n/           textos em português, inglês e francês
```

## Percurso de um reporte

1. O frontend envia o formulário (e a foto, caso exista) para `POST /api/reportes` com o token JWT da sessão.
2. A API valida a sessão, os campos e o local contra as opções do campus.
3. A foto é enviada para o Cloudinary e o texto (com a foto, se existir) é enviado ao modelo de verificação.
4. Sem suspeitas, o reporte passa a `Pendente` e fica público. Com suspeitas — ou se a IA falhar ou demorar mais de 15 segundos — fica `Em Revisão` à espera de um técnico.
5. Quando um técnico altera o estado, a API regista a alteração no histórico e cria notificações para o autor e para quem guardou o reporte. O Socket.IO entrega-as logo a quem tem a aplicação aberta; os restantes veem-nas ao voltar.
6. O autor e os técnicos veem os reportes `Em Revisão` e `Rejeitado`; os restantes só veem reportes públicos.

## Segurança e privacidade

- **Autenticação:** JWT assinado no backend (`Authorization: Bearer <token>`), com validade configurável (`JWT_EXPIRES_IN`, por omissão 7 dias).
- **Palavras-passe:** hash bcrypt (custo 10); nunca saem na API.
- **Perfis:** `membro` e `tecnico`; rotas de técnico protegidas por middleware de perfil.
- **Reportes anónimos:** a API pública não devolve o autor; o histórico só revela o nome do técnico a técnicos.
- **Segredos:** variáveis de ambiente no backend; nenhum segredo é versionado. O frontend só conhece o URL da API.
- **Fotos:** validação do tipo real do ficheiro e limite de 5 MB; upload para Cloudinary.
- **CORS:** aberto porque a autenticação usa o cabeçalho `Authorization` e não cookies.

## Tempo real

O servidor Socket.IO vive em `/api/socket.io` e autentica cada ligação com o token da sessão. Cada utilizador entra numa sala própria (`utilizador:<id>`), pelo que só recebe as suas notificações. Quando o estado de um reporte muda, o backend persiste a notificação na base de dados e emite o evento `notificacao` para os utilizadores afetados.

## Verificação automática com IA

A verificação é opcional e tolerante a falhas: sem chave, com erro ou acima de 15 segundos, o reporte fica `Em Revisão` para decisão humana. Os motivos sinalizados (`BAD_TITLE`, `BAD_DESCRIPTION`, `BAD_PHOTO`, `BAD_CATEGORY`, `BAD_LOCATION`, `INAPPROPRIATE`) só são visíveis aos técnicos, que podem aprovar ou rejeitar. A IA **não** decide sozinha a rejeição: apenas pré-seleciona o que deve ser revisto.

## Testes e qualidade

| Verificação | Onde | Comando |
|---|---|---|
| Testes da API | `backend/tests/` (Node test runner + MongoDB em memória) | `npm test` |
| Testes unitários do frontend | `frontend/src/**/*.spec.ts` (Vitest) | `npm run test:unit` |
| Testes E2E | `frontend/e2e/` (Playwright) | `npm run test:e2e` |
| Lint e formatação | `frontend/` (ESLint + Prettier + TypeScript) | `npm run lint` |
| Build de produção | `frontend/` (Angular CLI) | `npm run build` |

O pipeline de integração contínua (`.github/workflows/ci.yml`) executa automaticamente estas verificações em pushes e Pull Requests para `dev` e `master`.
