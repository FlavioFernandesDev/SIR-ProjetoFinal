# FixMyCampus: Backend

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
npm run criar-tecnico "Nome do Técnico" tecnico@ipvc.pt palavraPasse
```

## Dados de demonstração

Para ver a aplicação com conteúdo (desenvolvimento do frontend, reviews e demo):

```bash
npm run seed
```

Cria 7 contas e 15 reportes realistas nos blocos A, B e C, com estados, histórico e votos. Todas as contas usam a palavra-passe `demo12345`:

| Email | Perfil |
|---|---|
| `tecnico@demo.fixmycampus.test` | técnico |
| `ana@demo.fixmycampus.test` (também `bruno`, `carla`, `diogo`, `ines`, `joao`) | membro |

- Pode correr-se as vezes que for preciso: apaga os dados de demonstração anteriores e cria-os de novo.
- Só mexe nas contas `@demo.fixmycampus.test` e nos reportes delas. Os outros dados da base de dados nunca são tocados.
- Não corre com `NODE_ENV=production`.

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `PORT` | Porta do servidor (por omissão 3000) |
| `MONGODB_URI` | Ligação ao MongoDB Atlas |
| `JWT_SECRET` | Chave usada para assinar os tokens |
| `JWT_EXPIRES_IN` | Validade dos tokens (por omissão `7d`) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Conta do Cloudinary para as fotos dos reportes e de perfil (em alternativa, `CLOUDINARY_URL`). Opcionais: sem elas só falha o envio de fotos |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Verificação dos reportes com IA. Opcionais: sem a chave, todos os reportes esperam por um técnico |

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
| GET | `/api/auth/me` | Autenticado | Dados do utilizador autenticado e número de avarias `reportadas` e `votadas` |
| PATCH | `/api/auth/me` | Autenticado | Altera `nome`, `password` e/ou `foto` (ficheiro, em `multipart/form-data`). Exige sempre `passwordAtual` |
| POST | `/api/auth/me/confirmar` | Autenticado | Confirma a palavra-passe (`password`): `204` se estiver certa, `400` se não |
| GET | `/api/utilizadores` | Técnico | Lista utilizadores (filtro opcional `?perfil=membro\|tecnico`) |
| PATCH | `/api/utilizadores/:id/perfil` | Técnico | Altera o perfil de outro utilizador. Corpo: `perfil` |

## Reportes

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/reportes` | Público | Lista reportes com filtros, ordem e paginação. Por omissão, os mais votados primeiro (empate: o mais recente) |
| GET | `/api/reportes/meus` | Autenticado | Os reportes do utilizador com sessão iniciada (aceita os mesmos filtros) |
| GET | `/api/reportes/guardados` | Autenticado | Os reportes que o utilizador guardou (aceita os mesmos filtros) |
| GET | `/api/reportes/semelhantes` | Público | Reportes abertos no mesmo local e categoria (para sugerir votar em vez de duplicar) |
| GET | `/api/reportes/:id` | Público | Detalhe, com o histórico de estados |
| POST | `/api/reportes` | Membro | Cria um reporte. O autor é o utilizador autenticado, o estado inicial é `Em Revisão` e começa com 1 voto (o do autor) |
| POST | `/api/reportes/:id/votos` | Autenticado | "Também me afeta": vota ou, se já votou, retira o voto |
| PUT / DELETE | `/api/reportes/:id/guardar` | Membro (PUT), autenticado (DELETE) | Guarda ou retira o reporte dos guardados do utilizador. Responde `{ guardado }` |
| PATCH | `/api/reportes/:id/estado` | Técnico | Muda o estado, com nota (obrigatória para voltar atrás). Fica registado no histórico |

Filtros da lista (todos opcionais, combináveis): `?bloco=A`, `?piso=2`, `?estado=Em Revisão|Pendente|Em Curso|Resolvido|Rejeitado`,
`?categoria=Projetor`. Os blocos, pisos e categorias possíveis vêm de `GET /api/campus`. `estado` e `categoria` podem repetir-se para pedir vários (`?estado=Pendente&estado=Em Curso`). Ordem: `?ordem=votos|recentes|antigos` (por omissão `votos`). Paginação: `?pagina=1&limite=20` (máx. 100).
A resposta é `{ total, pagina, limite, reportes }`.

**O reporte é anónimo**, como foi dito no pitch: a lista e o detalhe não devolvem o `autor`. No histórico, o nome do técnico que mudou o estado (`por`) só vem para os técnicos. Só a resposta ao criar traz o `autor`, que é o próprio. Para o ecrã "Os meus" usar `/api/reportes/meus`.

Corpo do `POST` (JSON, sem foto):

```json
{
  "titulo": "Projetor sem HDMI",
  "descricao": "O cabo HDMI da sala não funciona.",
  "categoria": "Projetor",
  "local": { "bloco": "A", "piso": 2, "sala": "A.2.5" }
}
```

`descricao` e `local.sala` são opcionais. `estado`, `autor`, `votos` e `foto` enviados em JSON são ignorados.

### Campus (categorias, blocos, pisos e salas)

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/campus` | Público | Devolve `{ campus: { categorias, blocos, pisos, salas } }` |
| POST | `/api/campus/:tipo` | Técnico | Adiciona. Corpo: categorias `nome`; blocos `nome` e `pisos` (quantos tem, a contar do R/C); pisos `numero` e `bloco`; salas `nome`, `bloco` e `piso` |
| PATCH | `/api/campus/:tipo/:id` | Técnico | Muda o `nome` ou o `numero`. Os reportes que o usam mudam também. Nos blocos aceita também `pisos` (quantos tem): acrescenta ou remove os de cima |
| DELETE | `/api/campus/:tipo/:id` | Técnico | Remove. Os reportes que o usam ficam como estão |

`:tipo` é `categorias`, `blocos`, `pisos` ou `salas`. Cada bloco tem os seus pisos, e pelo menos um. As salas são só sugestões: `local.sala` aceita qualquer texto. Na primeira utilização o campus é criado com os valores iniciais e com as salas dos reportes já publicados.

### Votos ("Também me afeta")

- `POST /api/reportes/:id/votos` funciona como um botão: o primeiro pedido vota, o seguinte retira o voto. Responde `{ totalVotos, jaVotei }`.
- Quem cria o reporte já conta como afetado: o reporte começa com 1 voto e o autor não pode votar nem retirar esse voto (403).
- Não se vota em reportes `Resolvido` (409). Se o reporte for reaberto, volta a aceitar votos.
- A lista de quem votou nunca sai da API. Com sessão iniciada, a lista, o detalhe e os semelhantes trazem em cada reporte `jaVotei: true|false`, para o frontend mostrar o botão no estado certo, e `meu: true|false`, para o esconder no reporte do próprio. Sem sessão (ou com um token expirado) os campos não vêm.

### Guardados

Cada utilizador tem a sua lista de guardados e só ele a vê. O número de pessoas que guardaram cada reporte (`totalGuardados`) só vem para os técnicos. Com sessão iniciada, a lista, o detalhe e os semelhantes trazem também `guardado: true|false` em cada reporte.

### Estados (só técnicos)

`PATCH /api/reportes/:id/estado` com o corpo `{ "estado": "Em Curso", "nota": "A verificar" }`. A nota tem até 300 caracteres e só é obrigatória para voltar atrás, com o motivo.

| De | Para | Notas |
|---|---|---|
| Em Revisão | Pendente | Aprovar: o reporte passa a público |
| Em Revisão, Pendente | Rejeitado | O reporte é falso: deixa de ser público |
| Pendente | Em Curso | |
| Em Curso | Resolvido | |
| Resolvido | Em Curso | Reabrir: nota obrigatória |
| Em Curso | Pendente | Voltar atrás: nota obrigatória |
| Rejeitado | Em Revisão | Voltar a rever: nota obrigatória |

Um reporte `Em Revisão` ou `Rejeitado` só o veem o autor (em `/meus` e no detalhe) e os técnicos (com `?estado=`); para os outros não existe (404) e não aparece na lista nem nos semelhantes. Os técnicos não criam nem guardam reportes (403).

Qualquer outra mudança (saltar passos, repetir o estado, voltar atrás sem motivo) responde 400. Cada mudança fica no `historico` com o estado, o técnico, a data e a nota. A resposta é o detalhe do reporte já atualizado.

### Notificações

Quando um técnico muda o estado de um reporte, o autor e os membros que o têm nos guardados recebem uma notificação (uma só, mesmo que o autor também o tenha guardado). Fica na base de dados, para quem não tem a app aberta a ver depois.

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/notificacoes` | Autenticado | As 50 mais recentes do utilizador |
| PATCH | `/api/notificacoes/:id/lida` | Autenticado | Marca uma como lida |
| PATCH | `/api/notificacoes/lidas` | Autenticado | Marca todas como lidas |

As novas chegam também em tempo real pelo **Socket.IO** (`src/config/tempoReal.js`), no caminho `/api/socket.io`, com o token da sessão em `auth.token`. O evento é `notificacao` e traz `{ id, reporte, titulo, estado, lida, data, podeAbrir }`.

`podeAbrir` é `false` quando o reporte não é público (rejeitado ou em revisão) e quem recebe não é o autor: fica a saber, mas não pode ver o reporte.

### Verificação com IA (flags)

Ao criar, o reporte (com a foto, se houver) é enviado a um modelo do OpenRouter (`src/config/verificacao.js`):

- **Sem suspeitas:** passa logo a `Pendente`, com a nota "Aprovado automaticamente" no histórico.
- **Com suspeitas:** fica `Em Revisão` com `flags`, e um técnico aprova ou rejeita.
- **Sem chave, erro ou mais de 15 segundos:** fica `Em Revisão` sem `flags`, e decide um técnico.

Cada flag é `{ motivo, descricao }`. A `descricao` é opcional (até 200 caracteres) e o `motivo` é um destes: `BAD_TITLE`, `BAD_DESCRIPTION`, `BAD_PHOTO`, `BAD_CATEGORY`, `BAD_LOCATION`, `INAPPROPRIATE`. As `flags` só saem na API para os técnicos.

### Evitar duplicados

Antes de enviar o formulário, o frontend chama `GET /api/reportes/semelhantes?bloco=A&piso=2&categoria=Projetor&sala=A.2.5`. `bloco`, `piso` e `categoria` são obrigatórios; `sala` é opcional e compara-se sem distinguir maiúsculas. Devolve `{ total, reportes }` com até 5 reportes não resolvidos, os mais votados primeiro. Se vier algum, a aplicação sugere votar nele em vez de criar outro.

### Foto do reporte

Para anexar uma foto, enviar `multipart/form-data` com o ficheiro no campo `foto`. Os campos de `local` vão como `local[bloco]`, `local[piso]` e `local[sala]`:

```bash
curl -X POST http://localhost:3000/api/reportes \
  -H "Authorization: Bearer <token>" \
  -F titulo="Projetor sem HDMI" -F descricao="O cabo HDMI não funciona." -F categoria=Projetor \
  -F "local[bloco]=A" -F "local[piso]=2" -F "local[sala]=A.2.5" \
  -F "foto=@projetor.jpg;type=image/jpeg"
```

```js
// No frontend (Angular/Ionic): FormData, sem definir o Content-Type à mão
const dados = new FormData();
dados.append("titulo", titulo);
dados.append("local[bloco]", "A");
dados.append("local[piso]", "2");
dados.append("foto", ficheiro); // File vindo de <input type="file" accept="image/*" capture>
fetch("/api/reportes", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: dados });
```

- Formatos: JPG, PNG ou WebP. Tamanho máximo: 5 MB (`413` se passar). O tipo é confirmado pelo conteúdo do ficheiro, não só pelo que o cliente diz.
- A foto fica no **Cloudinary** e o reporte guarda só o URL em `foto`.
- Se os dados do reporte forem inválidos, a foto nem chega a ser enviada. Se o reporte não chegar a ser guardado depois do envio, a foto é apagada.
- Sem as variáveis `CLOUDINARY_*` no `.env`, o servidor funciona mas os pedidos com foto respondem `503`. Os pedidos sem foto não são afetados.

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

## CORS

A API aceita pedidos de qualquer origem, para o frontend a conseguir chamar (em `localhost:4200` ou no deploy). Pode ficar aberto porque o token vai no cabeçalho `Authorization` e não em cookies.

## Testes

```bash
npm test
```

Os testes usam uma base de dados MongoDB em memória (`mongodb-memory-server`), por isso não tocam na base de dados real. Para usar outra instância, definir `TEST_MONGODB_URI`.
