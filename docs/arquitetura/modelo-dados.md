# Modelo de dados

A base de dados é **MongoDB** (Atlas em produção; `mongodb-memory-server` nos testes), acedida através de **Mongoose**. Existem quatro coleções: `users`, `reportes`, `notificacoes` e `campus`.

```mermaid
erDiagram
    USER ||--o{ REPORTE : "cria (autor)"
    USER }o--o{ REPORTE : "vota (votos)"
    USER }o--o{ REPORTE : "guarda (guardados)"
    USER ||--o{ NOTIFICACAO : "recebe"
    REPORTE ||--o{ NOTIFICACAO : "origina"
    REPORTE }o--|| CAMPUS : "usa opções"

    USER {
      ObjectId _id
      string nome
      string email UK
      string password
      string perfil "membro | tecnico"
      string foto
      ObjectId[] guardados
    }
    REPORTE {
      ObjectId _id
      string titulo
      string descricao
      string categoria
      object local "{bloco, piso, sala}"
      string estado
      ObjectId autor
      ObjectId[] votos
      number totalVotos
      object[] historico
      object[] flags
      string foto
    }
    NOTIFICACAO {
      ObjectId _id
      ObjectId utilizador
      ObjectId reporte
      string titulo
      string estado
      boolean lida
      date data
    }
    CAMPUS {
      string _id "campus"
      object[] categorias
      object[] blocos
      object[] pisos
      object[] salas
    }
```

## `users` (modelo `User`)

| Campo | Tipo | Notas |
|---|---|---|
| `nome` | String | 2–80 caracteres, obrigatório |
| `email` | String | único, minúsculas, obrigatório |
| `password` | String | hash bcrypt, mínimo 8 caracteres, `select: false` |
| `perfil` | String | `membro` (por omissão) ou `tecnico` |
| `foto` / `fotoId` | String | URL no Cloudinary e id público (para substituição/remoção) |
| `guardados` | ObjectId[] | referências a `Reporte`; privado |

O `toJSON` transforma `_id` em `id` e remove `password`, `fotoId` e `guardados`. O índice em `guardados` serve para contar quantos utilizadores guardaram cada reporte.

## `reportes` (modelo `Reporte`)

| Campo | Tipo | Notas |
|---|---|---|
| `titulo` | String | 3–100 caracteres, obrigatório |
| `descricao` | String | opcional, até 1000 caracteres |
| `foto` / `fotoId` | String | URL e id no Cloudinary (opcionais) |
| `local` | Objeto | `bloco` e `piso` obrigatórios; `sala` opcional (até 30 caracteres) |
| `categoria` | String | obrigatória; validada contra as opções do campus |
| `estado` | String | `Em Revisão`, `Pendente`, `Em Curso`, `Resolvido` ou `Rejeitado` |
| `autor` | ObjectId | referência a `User` (nunca exposto na API pública) |
| `votos` | ObjectId[] | um voto por utilizador; o autor começa com o seu voto |
| `totalVotos` | Number | contador sincronizado com `votos` para ordenação |
| `historico` | Objeto[] | `{ estado, por?, data, nota? }` |
| `flags` | Objeto[] | `{ motivo, descricao? }` — suspeitas da IA, visíveis só a técnicos |
| `createdAt` / `updatedAt` | Date | automáticos (`timestamps`) |

**Estados e transições:**

| De | Para | Significado |
|---|---|---|
| `Em Revisão` | `Pendente`, `Rejeitado` | aprovar ou rejeitar |
| `Pendente` | `Em Curso`, `Rejeitado` | iniciar tratamento ou rejeitar |
| `Em Curso` | `Resolvido`, `Pendente` | resolver ou voltar atrás (com motivo) |
| `Resolvido` | `Em Curso` | reabrir (com motivo) |
| `Rejeitado` | `Em Revisão` | voltar a rever (com motivo) |

Os estados `Em Revisão` e `Rejeitado` são privados: só o autor e os técnicos os veem. Os índices `{ totalVotos: -1, createdAt: -1 }` e `{ local.bloco, local.piso, estado, categoria }` suportam a ordenação por votos e os filtros/duplicados.

## `notificacoes` (modelo `Notificacao`)

| Campo | Tipo | Notas |
|---|---|---|
| `utilizador` | ObjectId | destinatário |
| `reporte` | ObjectId | avaria que mudou de estado |
| `titulo` | String | título do reporte no momento |
| `estado` | String | novo estado (o texto é traduzido no frontend) |
| `lida` | Boolean | começa em `false` |
| `data` | Date | data de criação |

Índice `{ utilizador: 1, data: -1 }` para listar as 50 mais recentes de cada utilizador.

## `campus` (modelo `Campus`)

Documento único com `_id: "campus"` e as opções usadas pelo formulário de reporte:

- `categorias`: nome e ícone;
- `blocos`: nome;
- `pisos`: número e bloco (cada bloco tem os seus pisos);
- `salas`: sugestões (nome, bloco e piso).

Na primeira utilização é criado automaticamente com valores iniciais (categorias Wi-Fi, Projetor, Tomada, Casa de banho, Ar condicionado, Porta, Outro; blocos A, B, C; pisos 0–3; salas já usadas em reportes públicos). Os técnicos podem gerir estas opções; `optimisticConcurrency` evita perdas quando dois técnicos editam ao mesmo tempo.
