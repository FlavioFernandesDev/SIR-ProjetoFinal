# FixMyCampus · Backend

API REST em Node.js + Express, com MongoDB (Mongoose).

## Correr localmente

```bash
cd backend
npm install
cp .env.example .env   # preencher MONGODB_URI e JWT_SECRET
npm run dev
```

Criar o primeiro técnico (os registos pela API ficam sempre com perfil `membro`):

```bash
npm run criar-tecnico -- "Nome do Técnico" tecnico@ipvc.pt palavraPasse
```

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `PORT` | Porta do servidor (por omissão 3000) |
| `MONGODB_URI` | Ligação ao MongoDB Atlas |
| `JWT_SECRET` | Chave usada para assinar os tokens |
| `JWT_EXPIRES_IN` | Validade dos tokens (por omissão `7d`) |

## Estado da API

`GET /api/health` (público) devolve `200 { "estado": "ok", "baseDados": "ligada", "uptime": 12 }`.
Se a ligação ao MongoDB estiver em baixo responde `503 { "estado": "indisponivel", "baseDados": "desligada" }`,
por isso serve também como verificação de saúde no deploy.

## Autenticação

Os pedidos autenticados levam o cabeçalho `Authorization: Bearer <token>`.
Os erros são devolvidos no formato `{ "erro": "mensagem" }`.

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/auth/registo` | Público | Cria uma conta de membro. Corpo: `nome`, `email`, `password` (mín. 8 caracteres) |
| POST | `/api/auth/login` | Público | Devolve `{ token, utilizador }`. Corpo: `email`, `password` |
| GET | `/api/auth/me` | Autenticado | Dados do utilizador autenticado |
| PATCH | `/api/auth/me` | Autenticado | Altera `nome` e/ou `password` (exige `passwordAtual`) |
| GET | `/api/utilizadores` | Técnico | Lista utilizadores (filtro opcional `?perfil=membro\|tecnico`) |
| PATCH | `/api/utilizadores/:id/perfil` | Técnico | Altera o perfil de outro utilizador. Corpo: `perfil` |

Para proteger novas rotas:

```js
const { autenticar, exigirPerfil } = require("./src/middleware/auth");

router.post("/", autenticar, criarReporte);                                 // qualquer utilizador autenticado
router.patch("/:id/estado", autenticar, exigirPerfil("tecnico"), mudarEstado); // só técnicos
```

O utilizador autenticado fica disponível em `req.utilizador`.

## Testes

```bash
npm test
```

Os testes usam uma base de dados MongoDB em memória (`mongodb-memory-server`), por isso não tocam na base de dados real. Para usar outra instância, definir `TEST_MONGODB_URI`.
