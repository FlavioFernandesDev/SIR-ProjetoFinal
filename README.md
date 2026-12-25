# FixMyCampus

Aplicação web para reportar avarias no campus, votar nas que também nos afetam e acompanhar a resolução.

**Protótipo online: [fixmycampus.siano.me](https://fixmycampus.siano.me)**

Abre no browser do telemóvel ou do computador, sem instalar nada. No telemóvel também se pode adicionar ao ecrã principal.

Projeto final de Sistemas de Informação em Rede (SIR), ESTG, IPVC, 2026/27. Grupo `PFSIR_G07`:

| Elemento | Nº de aluno |
|---|---|
| Afonso Barbosa (representante) | 33157 |
| Henrique Siano Fernandes | 33393 |
| Flávio Fernandes | 33215 |

## O problema e a solução

Pequenas avarias (um projetor sem cabo HDMI, um autoclismo com fuga, o ar condicionado parado) demoram a ser resolvidas porque ninguém sabe onde as reportar nem quais são as mais urgentes.

No FixMyCampus, quem encontra a avaria indica o que é e onde está, com foto se quiser. Os outros votam em "Também me afeta", e as avarias que afetam mais pessoas sobem na lista. Os técnicos tratam delas e quem reportou é avisado de cada mudança.

## Como usar o protótipo

### Experimentar em 5 passos

1. Abre [fixmycampus.siano.me](https://fixmycampus.siano.me). A lista de avarias é pública, por isso podes explorá-la sem conta.
2. Toca no ícone de conta, no topo, e escolhe **Criar conta**. Pede nome, email e uma palavra-passe com pelo menos 8 caracteres.
3. Abre **Reportar**, escolhe a categoria, escreve um título e indica o bloco e o piso. A descrição, a sala e a foto são opcionais.
4. Toca em **Criar**. Uma IA verifica o reporte: se não encontrar nada suspeito, ele fica logo público. Caso contrário, espera pela decisão de um técnico.
5. Acompanha-o em **Definições → Meus reportes**. Quando um técnico mudar o estado, recebes uma notificação no sino.

> O protótipo guarda dados reais: o que criares fica visível para todos. Não ponhas dados pessoais no texto nem nas fotos.

### Contas de demonstração

Para experimentar sem criar conta, entra com uma destas:

| Perfil | Email | Palavra-passe |
| ------- | --------------- | ---------- |
| Membro | `test@gmail.com` | `12345678` |
| Técnico | `admin@gmail.com` | `12345678` |

São partilhadas por todos: não mudes a palavra-passe nem o perfil destas contas.

### O que cada pessoa pode fazer

| Ação | Sem conta | Membro | Técnico |
|---|:---:|:---:|:---:|
| Ver, pesquisar, filtrar e ordenar avarias | ✓ | ✓ | ✓ |
| Ver o detalhe e o histórico de uma avaria | ✓ | ✓ | ✓ |
| Mudar o tema e o idioma | ✓ | ✓ | ✓ |
| Editar o perfil e a palavra-passe | | ✓ | ✓ |
| Reportar avarias | | ✓ | |
| Votar em "Também me afeta" | | ✓ | |
| Guardar avarias e receber notificações | | ✓ | |
| Aprovar ou rejeitar reportes suspeitos | | | ✓ |
| Mudar o estado, de uma ou de várias avarias | | | ✓ |
| Gerir categorias, blocos, pisos e salas | | | ✓ |

As contas novas são sempre de membro. Para testar como técnico, usa a [conta de demonstração](#contas-de-demonstração).

### Como membro

- **Encontrar avarias:** a lista abre com as avarias pendentes e em curso; para ver as resolvidas, escolhe **Resolvido** em **Filtrar**. Pesquisa por texto ou sala, filtra por estado e categoria, e ordena por mais votadas, mais recentes ou mais antigas.
- **Votar:** abre uma avaria e toca em **Também me afeta**. Tocar outra vez retira o voto. O teu próprio reporte já começa com o teu voto, por isso não mostra o botão. As avarias resolvidas não aceitam votos.
- **Evitar repetidos:** ao reportar, se já houver uma avaria aberta da mesma categoria no mesmo local, a aplicação sugere votar nela.
- **Guardar:** toca no marcador de uma avaria para a seguires em **Definições → Guardados**. Também recebes notificações dessas avarias.
- **Anonimato:** o teu nome não aparece nos reportes, nem na aplicação nem na API pública. O nome do técnico que mudou o estado só é visível para outros técnicos.
- **Acompanhar:** a página da avaria mostra o histórico, do estado mais recente para o mais antigo.
- **Personalizar:** em **Definições** podes escolher tema claro, escuro ou do sistema, e português, inglês ou francês.

### Como técnico

- **Aprovar:** mostra os reportes que a IA não aprovou, com os motivos de suspeita. No menu de três pontos de cada cartão, aprova os verdadeiros e rejeita os falsos.
- **Avarias:** no mesmo menu passas a avaria ao estado seguinte, com uma nota opcional, ou voltas atrás, com o motivo obrigatório. Uma avaria pendente também se pode rejeitar. Com **Selecionar várias** avanças ou rejeitas muitas de uma vez; voltar atrás faz-se uma a uma.
- **Ver as rejeitadas:** escolhe **Rejeitado** em **Filtrar**. Este filtro só aparece aos técnicos.
- **Definições → Campus:** adiciona, muda ou remove as categorias, os blocos, os pisos e as salas que aparecem no formulário.

### Os estados de uma avaria

```mermaid
stateDiagram-v2
    state "Em Revisão" as Revisao
    state "Em Curso" as Curso
    [*] --> Revisao: reporte criado
    Revisao --> Pendente: aprovado pela IA ou por um técnico
    Revisao --> Rejeitado: reporte falso
    Pendente --> Curso: técnico começa
    Pendente --> Rejeitado: reporte falso
    Curso --> Resolvido: técnico termina
    Resolvido --> Curso: reabrir, com motivo
    Curso --> Pendente: voltar atrás, com motivo
    Rejeitado --> Revisao: voltar a rever, com motivo
```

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

| Parte | Tecnologia | Função |
|---|---|---|
| Frontend | Ionic, Angular, TypeScript | Ecrãs, adaptados a telemóvel e computador |
| API | Node.js, Express | Regras do projeto, permissões e validação |
| Base de dados | MongoDB Atlas, Mongoose | Utilizadores, reportes, notificações e opções do campus |
| Autenticação | JWT, bcrypt | Sessões e perfis `membro` e `tecnico` |
| Tempo real | Socket.IO | Notificações de mudança de estado |
| Fotos | Cloudinary | Guarda as imagens; a base de dados só guarda o endereço |
| Verificação | OpenRouter | Assinala reportes falsos, impróprios ou com dados errados |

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
├── scripts/            criação de contas de técnico
├── src/
│   ├── routes/         endereços da API e permissões
│   ├── controllers/    lógica de cada pedido
│   ├── models/         User, Reporte, Notificacao e Campus
│   ├── middleware/     autenticação, envio de fotos e erros
│   ├── config/         MongoDB, Cloudinary, Socket.IO e IA
│   └── docs/           especificação OpenAPI
└── tests/              testes da API
frontend/
├── e2e/                testes Playwright
└── src/app/
    ├── avarias/  detalhe/  reportar/  aprovar/       ecrãs principais
    ├── login/  perfil/  definicoes/                  conta e opções
    ├── core/           serviços, guards e modelos
    ├── shared/         componentes reutilizados
    └── i18n/           textos em português, inglês e francês
```

### API

A documentação interativa (Swagger) está em [fixmycampus.siano.me/api-docs](https://fixmycampus.siano.me/api-docs/). Para usar no Postman, importa [`/api-docs.json`](https://fixmycampus.siano.me/api-docs.json). Com o backend a correr localmente, está em `http://localhost:3000/api-docs`.

As regras de cada rota (votos, estados, notificações, verificação com IA e fotos) estão explicadas no [README do backend](backend/README.md).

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

### Testes

- **Backend:** `npm test` em `backend/`. Usa uma base de dados em memória e não toca no Atlas.
- **Frontend:** `npm run test:unit` e `npm run test:e2e` em `frontend/`.

## Deploy

O protótipo está em [fixmycampus.siano.me](https://fixmycampus.siano.me), com a aplicação e a API (`/api`) no mesmo domínio. Para ver se está a funcionar, [`/api/health`](https://fixmycampus.siano.me/api/health) deve devolver `"estado":"ok"`.

O endereço da API usado no build de produção vem de `frontend/src/environments/environment.prod.ts`. O protótipo online usa `/api`, mas o ficheiro no repositório ainda tem o endereço antigo do Render: antes de fazer o build, muda `apiUrl` para `'/api'`.

As palavras-passe e chaves nunca vão para o repositório.

## Como trabalhamos

- Uma branch por issue (`feature/<número>-<nome>`), com `Closes #<número>` na descrição do Pull Request.
- Os Pull Requests vão para `dev`; no fim de cada sprint, `dev` passa para `master`.
- Cada um faz merge do próprio PR quando os testes passam. Se mexer em código partilhado (modelos, autenticação, `app.js`), pede antes uma review.
