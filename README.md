# FixMyCampus

Aplicação web para reportar avarias no campus, acompanhar cada resolução e assim obter uma melhor experiência académica.

**Protótipo online: [fixmycampus.siano.me](https://fixmycampus.siano.me)**

Projeto final de Sistemas de Informação em Rede (SIR), ESTG, IPVC, 2026/27. Grupo PFSIR_G07:

|                                |       |
| ------------------------------ | ----- |
| Afonso Barbosa (representante) | 33157 |
| Henrique Siano Fernandes       | 33393 |
| Flávio Fernandes               | 33215 |

## O problema e a solução

Pequenas avarias (um projetor sem cabo HDMI, um autoclismo com fuga, o ar condicionado parado) demoram a ser resolvidas porque ninguém sabe onde as reportar nem quais são as mais urgentes.

No FixMyCampus, quem encontra a avaria indica o que é e onde está, com foto se quiser. Os outros votam em «Também me afeta», e as avarias que afetam mais pessoas sobem na lista. Os técnicos tratam delas e quem reportou é avisado de cada mudança.

## Como usar o protótipo

Para experimentar sem criar conta, podes entrar com uma destas:

| Perfil  | Email             | Palavra-passe |
| ------- | ----------------- | ------------- |
| Membro  | `test@gmail.com`  | `12345678`    |
| Técnico | `admin@gmail.com` | `12345678`    |

São partilhadas por todos: não mudes a palavra-passe nem o perfil destas contas.

1. Abre [fixmycampus.siano.me](https://fixmycampus.siano.me). A lista de avarias é pública, por isso podes explorá-la sem conta.
2. Clica no canto superior direito para fazer login com uma conta membro.
3. Explora a lista de avarias e o detalhe de cada uma.
4. Abre o formulário para reportar, escolhe a categoria, escreve um título e indica o bloco e o piso. A descrição, a sala e a foto são opcionais.
5. Depois de reportares uma avaria, um modelo de IA verifica o reporte. Se não encontrar nada suspeito, fica logo público; caso contrário, espera pela decisão de um técnico.
6. Entra como técnico, altera o estado da avaria e verifica se o membro recebe a notificação.

> O protótipo guarda os dados: o que criares fica visível para todos. Não ponhas dados pessoais no texto nem nas fotos.

Para testar localmente com conteúdo realista, corre `cd backend && npm run seed` (ver [README do backend](backend/README.md#dados-de-demonstração)).

### O que cada pessoa pode fazer

| Ação                                        | Sem conta | Membro | Técnico |
| ------------------------------------------- | :-------: | :----: | :-----: |
| Ver, pesquisar, filtrar e ordenar avarias   |     X     |   X    |    X    |
| Ver o detalhe e o histórico de uma avaria   |     X     |   X    |    X    |
| Mudar o tema e o idioma                     |     X     |   X    |    X    |
| Editar o perfil e a palavra-passe           |           |   X    |    X    |
| Reportar avarias                            |           |   X    |         |
| Votar em «Também me afeta»                  |           |   X    |         |
| Guardar avarias e receber notificações      |           |   X    |         |
| Aprovar ou rejeitar reportes suspeitos      |           |        |    X    |
| Mudar o estado, de uma ou de várias avarias |           |        |    X    |
| Gerir categorias, blocos, pisos e salas     |           |        |    X    |

### Os estados de uma avaria

| Estado         | O que significa                        | Quem vê          | Pode passar a       | Pode voltar a (com motivo) |
| -------------- | -------------------------------------- | ---------------- | ------------------- | -------------------------- |
| **Em Revisão** | Espera pela decisão de um técnico      | Autor e técnicos | Pendente, Rejeitado |                            |
| **Pendente**   | Aprovada, à espera de ser tratada      | Todos            | Em Curso, Rejeitado |                            |
| **Em Curso**   | Um técnico está a tratar dela          | Todos            | Resolvido           | Pendente                   |
| **Resolvido**  | Está arranjada e já não aceita votos   | Todos            |                     | Em Curso                   |
| **Rejeitado**  | Um técnico viu que o reporte era falso | Autor e técnicos |                     | Em Revisão                 |

Os reportes em revisão ou rejeitados só são visíveis para quem os criou e para os técnicos. Para voltar atrás, o técnico tem de indicar o motivo, que fica no histórico.

## Arquitetura

O frontend é uma aplicação de página única que comunica com uma API REST. Uma ligação Socket.IO entrega as notificações em tempo real. As chaves dos serviços externos ficam só no backend.

```mermaid
flowchart LR
    U["Browser"] --> F["Frontend<br/>Ionic + Angular"]
    F -->|"REST, JSON e JWT"| B["Backend<br/>Node.js + Express"]
    B -.->|"Socket.IO: notificações"| F
    B --> M[("MongoDB Atlas")]
    B -->|"fotos"| C["Cloudinary"]
    B -->|"verificação dos reportes"| O["OpenRouter (IA)"]
```

| Parte         | Tecnologia                  | Função                                                    |
| ------------- | --------------------------- | --------------------------------------------------------- |
| Frontend      | Ionic, Angular, TypeScript  | Ecrãs, adaptados a telemóvel e computador                 |
| API           | Node.js, Express            | Regras do projeto, permissões e validação                 |
| Base de dados | MongoDB Atlas, Mongoose     | Utilizadores, reportes, notificações e opções do campus   |
| Autenticação  | JWT, bcrypt                 | Sessões e perfis `membro` e `tecnico`                     |
| Tempo real    | Socket.IO                   | Notificações de mudança de estado                         |
| Fotos         | Cloudinary                  | Guarda as imagens; a base de dados só guarda o endereço   |
| Verificação   | OpenRouter (Mistral nano 5) | Assinala reportes falsos, impróprios ou com dados errados |

Para mais detalhe, ver [`docs/arquitetura/arquitetura.md`](docs/arquitetura/arquitetura.md) e [`docs/arquitetura/modelo-dados.md`](docs/arquitetura/modelo-dados.md).

### O percurso de um reporte

1. O frontend envia o formulário e a foto para `POST /api/reportes`, com o token da sessão.
2. A API confirma a sessão e valida os dados.
3. Ao mesmo tempo, a foto segue para o Cloudinary e o reporte para a IA.
4. Sem suspeitas, o reporte fica `Pendente` e público. Com suspeitas, ou se a IA falhar ou demorar mais de 15 segundos, fica `Em Revisão` à espera de um técnico.
5. Quando um técnico muda o estado, a API regista a mudança no histórico e guarda uma notificação para o autor e para quem guardou a avaria. O Socket.IO entrega-a logo a quem tem a aplicação aberta; os outros veem-na quando voltarem.

### Organização do código

```
backend/
├── index.js            arranque do servidor, base de dados e Socket.IO
├── scripts/            criação de técnico e dados de demonstração
├── src/
│   ├── routes/         endereços da API e permissões
│   ├── controllers/    lógica de cada pedido
│   ├── models/         User, Reporte, Notificacao e Campus
│   ├── middleware/     autenticação, envio de fotos e erros
│   ├── config/         MongoDB, Cloudinary, Socket.IO e IA
│   ├── utils/          erros, tokens e notificações
│   └── docs/           especificação OpenAPI
└── tests/              testes da API
frontend/
├── e2e/                testes Playwright
└── src/app/
    ├── avarias/  detalhe/  reportar/  aprovar/       ecrãs principais
    ├── login/  perfil/  definicoes/                  conta e opções
    ├── core/           serviços, guards, interceptor e modelos
    ├── shared/         componentes reutilizados
    └── i18n/           textos em português, inglês e francês
```

### API

A documentação interativa (Swagger) está em [fixmycampus.siano.me/api-docs](https://fixmycampus.siano.me/api-docs/). Para usar no Postman, importa [`/api-docs.json`](https://fixmycampus.siano.me/api-docs.json). Com o backend a correr localmente, está em `http://localhost:3000/api-docs`.

As regras de cada rota (votos, estados, notificações, verificação com IA e fotos) estão explicadas no [README do backend](backend/README.md).

## Documentação

| Documento | Conteúdo |
|---|---|
| [`docs/README.md`](docs/README.md) | Índice geral da documentação |
| [`docs/planeamento/roadmap.md`](docs/planeamento/roadmap.md) | Fases, sprints, marcos e trabalho futuro |
| [`docs/planeamento/decisoes.md`](docs/planeamento/decisoes.md) | Decisões técnicas e de produto |
| [`docs/evidencias/README.md`](docs/evidencias/README.md) | Inquérito inicial, guiões e evidências de contacto |
| [`docs/avaliacao/guia-testes.md`](docs/avaliacao/guia-testes.md) | Guia de teste do protótipo |
| [`docs/avaliacao/limitacoes-conhecidas.md`](docs/avaliacao/limitacoes-conhecidas.md) | Limitações e trabalho futuro |
| [`docs/avaliacao/formulario-feedback.md`](docs/avaliacao/formulario-feedback.md) | Formulário de feedback para avaliação |
| [`docs/utilizacao-ia.md`](docs/utilizacao-ia.md) | Ferramentas de IA, finalidade e validação |
| [`docs/apresentacoes/`](docs/apresentacoes/) | Pitch da Fase 1 (v1–v3) e mockup navegável |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Fluxo de branches, commits, PRs e revisão |
| [`CHANGELOG.md`](CHANGELOG.md) | Histórico de versões |

## Correr localmente

Copia `backend/.env.example` para `backend/.env` e preenche pelo menos `MONGODB_URI` e `JWT_SECRET` (pede os valores ao grupo). Sem as chaves do Cloudinary não se enviam fotos; sem a do OpenRouter, todos os reportes esperam por um técnico.

**Com Docker**, na raiz do projeto:

```bash
docker compose up
```

**Sem Docker**, com uma versão LTS recente do Node.js, em dois terminais:

```bash
cd backend
npm install
npm run dev
```

```bash
cd frontend
npm install
npm start
```

A aplicação fica em `http://localhost:4200` e a API em `http://localhost:3000`. Com Docker, podes mudar as portas com `FRONTEND_PORT` e `BACKEND_PORT`; se mudares a do backend, muda também o `apiUrl` em `frontend/src/environments/environment.ts`.

Para criar um técnico, dentro de `backend/`:

```bash
npm run criar-tecnico "Nome do Técnico" tecnico@ipvc.pt palavraPasse
```

### Testes e qualidade

- **Backend:** `npm test` em `backend/`. Usa uma base de dados em memória e não toca no Atlas.
- **Frontend:** `npm run lint`, `npm run build`, `npm run test:unit` e `npm run test:e2e` em `frontend/`.
- **CI:** o workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) corre automaticamente estas verificações em pushes e Pull Requests para `dev` e `master`.

As palavras-passe e chaves nunca vão para o repositório.

## Como trabalhamos

O processo completo está em [`CONTRIBUTING.md`](CONTRIBUTING.md). Em resumo:

- Uma branch por issue (`feature/<número>-<nome>`, `fix/<número>-<nome>`, `docs/<número>-<nome>`), com `Closes #<número>` na descrição do Pull Request.
- Os Pull Requests vão para `dev`; no fim de cada sprint, `dev` passa para `master`.
- Cada PR precisa da CI verde e de revisão de outro elemento antes do merge.
- Commits em Conventional Commits; decisões e evidências registadas em `docs/`.
- Issues organizadas por labels e milestones no quadro [FixMyCampus](https://github.com/users/FlavioFernandesDev/projects/5).
