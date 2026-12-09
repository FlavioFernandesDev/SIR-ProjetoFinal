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

## Reportes

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/reportes` | Público | Lista reportes ordenados por votos (empate: o mais recente primeiro) |
| GET | `/api/reportes/meus` | Autenticado | Os reportes do utilizador com sessão iniciada (aceita os mesmos filtros) |
| GET | `/api/reportes/:id` | Público | Detalhe, com o histórico de estados |
| POST | `/api/reportes` | Autenticado | Cria um reporte. O autor é o utilizador autenticado e o estado inicial é `Pendente` |

Filtros da lista (todos opcionais, combináveis): `?bloco=A|B|C`, `?piso=0..3`, `?estado=Pendente|Em Análise|Resolvido`,
`?categoria=Wi-Fi|Projetor|Tomada|Casa de banho|Ar condicionado|Porta|Outro`. Paginação: `?pagina=1&limite=20` (máx. 100).
A resposta é `{ total, pagina, limite, reportes }`.

**O reporte é anónimo**, como foi dito no pitch: a lista e o detalhe públicas não devolvem o `autor`, e no histórico só aparece o nome de quem é técnico. Para o ecrã "Os meus" usar `/api/reportes/meus`.

Corpo do `POST`:

```json
{
  "titulo": "Projetor sem HDMI",
  "descricao": "O cabo HDMI da sala não funciona.",
  "categoria": "Projetor",
  "local": { "bloco": "A", "piso": 2, "sala": "A.2.5" },
  "foto": "/uploads/projetor.jpg"
}
```

`foto` e `local.sala` são opcionais. `estado`, `autor` e `votos` enviados no corpo são ignorados.

**Para quem trabalha nas issues seguintes**

- **Votos (#5):** o modelo `Reporte` tem `votos` (lista de ids de utilizadores) e `totalVotos`. Basta fazer `push` em `votos` e `save()`: o `totalVotos` recalcula-se sozinho ao guardar (não funciona com `updateOne`/`findOneAndUpdate`). A lista `votos` nunca sai na API.
- **Estados (#5):** ao mudar o `estado`, acrescentar uma entrada a `historico` (`{ estado, por, nota }`).
- **Upload (#6):** `foto` guarda o caminho ou URL da imagem.

## Documentação (Swagger) e Postman

- Swagger UI: `http://localhost:3000/api-docs`
- Especificação OpenAPI em JSON: `http://localhost:3000/api-docs.json`. No Postman: **Import → Link** e colar este URL, que cria a coleção com todas as rotas.
- A especificação está em `src/docs/openapi.js`: ao acrescentar uma rota, acrescentar também lá.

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
