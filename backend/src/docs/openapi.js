const Reporte = require("../models/Reporte");
const Campus = require("../models/Campus");
const { PERFIS } = require("../models/User");

const erro = (descricao) => ({
  description: descricao,
  content: { "application/json": { schema: { $ref: "#/components/schemas/Erro" } } },
});

const semSessao = erro("Sem sessão iniciada ou token inválido");
const semPermissao = erro("Não tem permissão para esta operação");
const naoEncontrado = erro("Não encontrado");
const dadosInvalidos = erro("Dados inválidos");

const seguranca = [{ bearerAuth: [] }];

const parametroId = (descricao) => ({
  name: "id",
  in: "path",
  required: true,
  description: descricao,
  schema: { type: "string", example: "665f1c2e8b3a4d0012a1b2c3" },
});

const filtro = (name, description, schema) => ({ name, in: "query", required: false, description, schema });

// Filtros, paginação e resposta partilhados pela lista pública
// e por "os meus reportes".
const parametrosLista = [
  filtro("bloco", "Filtra por bloco", { type: "string", example: "A" }),
  filtro("piso", "Filtra por piso", {
    type: "integer",
  }),
  filtro("estado", "Filtra por estado (pode repetir-se)", {
    type: "array",
    items: { type: "string", enum: Reporte.ESTADOS },
  }),
  filtro("categoria", "Filtra por categoria (pode repetir-se)", {
    type: "array",
    items: { type: "string", example: "Projetor" },
  }),
  filtro("ordem", "Ordem da lista", { type: "string", enum: ["votos", "recentes", "antigos"], default: "votos" }),
  filtro("pagina", "Número da página (a começar em 1)", { type: "integer", minimum: 1, default: 1 }),
  filtro("limite", "Reportes por página", { type: "integer", minimum: 1, maximum: 100, default: 20 }),
];

const respostaLista = {
  200: {
    description: "Página de reportes",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            total: { type: "integer", description: "Total de reportes que cumprem os filtros" },
            pagina: { type: "integer" },
            limite: { type: "integer" },
            reportes: { type: "array", items: { $ref: "#/components/schemas/Reporte" } },
          },
        },
      },
    },
  },
  400: erro("Filtro ou paginação inválidos"),
};

const respostaReporte = (descricao) => ({
  description: descricao,
  content: {
    "application/json": {
      schema: { type: "object", properties: { reporte: { $ref: "#/components/schemas/Reporte" } } },
    },
  },
});

const respostaSaude = (descricao, estado, baseDados) => ({
  description: descricao,
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          estado: { type: "string", enum: ["ok", "indisponivel"], example: estado },
          baseDados: { type: "string", enum: ["ligada", "desligada"], example: baseDados },
          uptime: { type: "integer", example: 12, description: "Segundos desde o arranque" },
        },
      },
    },
  },
});

const respostaCampus = (descricao) => ({
  description: descricao,
  content: {
    "application/json": {
      schema: { type: "object", properties: { campus: { $ref: "#/components/schemas/Campus" } } },
    },
  },
});

const parametroTipo = {
  name: "tipo",
  in: "path",
  required: true,
  schema: { type: "string", enum: ["categorias", "blocos", "pisos", "salas"] },
};

const corpoOpcao = {
  required: true,
  content: { "application/json": { schema: { $ref: "#/components/schemas/OpcaoCampus" } } },
};

const segurancaOpcional = [{}, { bearerAuth: [] }];

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "FixMyCampus API",
    version: "1.0.0",
    description:
      "API REST do FixMyCampus (IPVC). Os pedidos autenticados levam o cabeçalho `Authorization: Bearer <token>`. " +
      "Os erros vêm sempre no formato `{ \"erro\": \"mensagem\" }`.",
  },
  tags: [
    { name: "Sistema", description: "Estado da API" },
    { name: "Autenticação", description: "Registo, login e perfil" },
    { name: "Utilizadores", description: "Gestão de utilizadores (só técnicos)" },
    { name: "Reportes", description: "Avarias reportadas pela comunidade" },
    { name: "Campus", description: "Categorias, blocos, pisos e salas, geridos pelos técnicos" },
    { name: "Notificações", description: "Mudanças de estado das avarias do utilizador e das que guardou" },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
    schemas: {
      Erro: {
        type: "object",
        properties: { erro: { type: "string", example: "Mensagem de erro" } },
      },
      Utilizador: {
        type: "object",
        properties: {
          id: { type: "string" },
          nome: { type: "string", example: "Ana Costa" },
          email: { type: "string", example: "ana@ipvc.pt" },
          perfil: { type: "string", enum: PERFIS },
          foto: { type: "string", format: "uri", description: "Foto de perfil (só vem se existir)" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      SessaoIniciada: {
        type: "object",
        properties: { token: { type: "string" }, utilizador: { $ref: "#/components/schemas/Utilizador" } },
      },
      AutorResumo: {
        type: "object",
        properties: { id: { type: "string" }, nome: { type: "string", example: "Ana Costa" } },
      },
      Local: {
        type: "object",
        required: ["bloco", "piso"],
        properties: {
          bloco: { type: "string", example: "A" },
          piso: { type: "integer", example: 2 },
          sala: { type: "string", maxLength: 30, example: "A.2.5" },
        },
      },
      EntradaHistorico: {
        type: "object",
        properties: {
          estado: { type: "string", enum: Reporte.ESTADOS },
          por: {
            type: "string",
            description: "Só vem para técnicos: nome do técnico que mudou o estado. Não vem quando foi o autor do reporte ou a aprovação automática.",
            example: "João Técnico",
          },
          data: { type: "string", format: "date-time" },
          nota: { type: "string", example: "Reporte criado" },
        },
      },
      Flag: {
        type: "object",
        required: ["motivo"],
        properties: {
          motivo: { type: "string", enum: Reporte.MOTIVOS_FLAG },
          descricao: {
            type: "string",
            maxLength: Reporte.FLAG_DESCRICAO_MAX,
            example: "A foto mostra um gato e não um projetor.",
          },
        },
      },
      Reporte: {
        type: "object",
        properties: {
          id: { type: "string" },
          titulo: { type: "string", example: "Projetor sem HDMI" },
          descricao: { type: "string", example: "O cabo HDMI da sala não funciona há duas semanas." },
          foto: {
            type: "string",
            format: "uri",
            description: "Endereço da foto no Cloudinary (só vem se existir)",
            example: "https://res.cloudinary.com/exemplo/image/upload/projetor.jpg",
          },
          local: { $ref: "#/components/schemas/Local" },
          categoria: { type: "string", example: "Projetor" },
          estado: { type: "string", enum: Reporte.ESTADOS },
          totalVotos: { type: "integer", example: 23, description: "Inclui o voto do autor" },
          jaVotei: {
            type: "boolean",
            description: "Só vem com sessão iniciada: se o utilizador já votou (o autor conta sempre como votado)",
          },
          meu: {
            type: "boolean",
            description: "Só vem com sessão iniciada: se foi o utilizador que o criou (e por isso não pode votar)",
          },
          totalGuardados: {
            type: "integer",
            example: 4,
            description: "Só vem para técnicos: quantas pessoas guardaram o reporte",
          },
          guardado: {
            type: "boolean",
            description: "Só vem com sessão iniciada: se o utilizador tem o reporte nos guardados",
          },
          historico: {
            type: "array",
            description: "Só vem no detalhe e na resposta à mudança de estado, do mais antigo para o mais recente",
            items: { $ref: "#/components/schemas/EntradaHistorico" },
          },
          flags: {
            type: "array",
            description: "Só vem para técnicos: o que a IA achou suspeito ao criar",
            items: { $ref: "#/components/schemas/Flag" },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      ReporteCriado: {
        type: "object",
        description: "O reporte acabado de criar, só para o seu autor: traz o `autor` e o histórico com quem o criou.",
        properties: {
          id: { type: "string" },
          titulo: { type: "string", example: "Projetor sem HDMI" },
          descricao: { type: "string", example: "O cabo HDMI da sala não funciona." },
          foto: { type: "string", format: "uri", description: "Endereço da foto no Cloudinary (só vem se existir)" },
          local: { $ref: "#/components/schemas/Local" },
          categoria: { type: "string", example: "Projetor" },
          estado: {
            type: "string",
            enum: ["Em Revisão", "Pendente"],
            description: "`Pendente` se a IA o aprovou; `Em Revisão` se espera por um técnico",
          },
          autor: { $ref: "#/components/schemas/AutorResumo" },
          totalVotos: { type: "integer", example: 1, description: "Começa com o voto do autor" },
          historico: {
            type: "array",
            items: {
              type: "object",
              properties: {
                estado: { type: "string", enum: Reporte.ESTADOS },
                por: { $ref: "#/components/schemas/AutorResumo" },
                data: { type: "string", format: "date-time" },
                nota: { type: "string", example: "Reporte criado" },
              },
            },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      OpcaoCampus: {
        type: "object",
        description: "`numero` nos pisos e `nome` nos outros. Ao adicionar: `pisos` num bloco, `bloco` num piso, `bloco` e `piso` numa sala.",
        properties: {
          nome: { type: "string", maxLength: Campus.NOME_MAX, example: "A.2.5" },
          numero: { type: "integer", minimum: Campus.PISO_MIN, maximum: Campus.PISO_MAX },
          pisos: {
            type: "integer",
            minimum: 1,
            maximum: Campus.PISO_MAX - Campus.PISO_MIN + 1,
            description:
              `Quantos pisos tem o bloco. Num novo contam do R/C (0), até ${Campus.PISO_MAX + 1}; ao mudar, acrescentam-se ou removem-se os de cima`,
          },
          bloco: { type: "string", example: "A" },
          piso: { type: "integer", example: 2 },
        },
      },
      Campus: {
        type: "object",
        properties: {
          id: { type: "string", example: "campus" },
          categorias: {
            type: "array",
            items: {
              type: "object",
              properties: { id: { type: "string" }, nome: { type: "string" }, icone: { type: "string" } },
            },
          },
          blocos: {
            type: "array",
            items: { type: "object", properties: { id: { type: "string" }, nome: { type: "string" } } },
          },
          pisos: {
            type: "array",
            description: "Cada bloco tem os seus",
            items: {
              type: "object",
              properties: { id: { type: "string" }, numero: { type: "integer" }, bloco: { type: "string" } },
            },
          },
          salas: {
            type: "array",
            description: "Sugestões para o campo sala, que aceita qualquer texto",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                nome: { type: "string" },
                bloco: { type: "string" },
                piso: { type: "integer" },
              },
            },
          },
        },
      },
      Notificacao: {
        type: "object",
        properties: {
          id: { type: "string" },
          reporte: { type: "string", description: "Id do reporte" },
          titulo: { type: "string", example: "Projetor sem HDMI" },
          estado: { type: "string", enum: Reporte.ESTADOS, description: "O estado para que passou" },
          lida: { type: "boolean" },
          data: { type: "string", format: "date-time" },
          podeAbrir: { type: "boolean", description: "`false` se o reporte não é público (rejeitado ou em revisão) e não é do utilizador. Não vem ao marcar como lida" },
        },
      },
      NovoReporte: {
        type: "object",
        required: ["titulo", "categoria", "local"],
        properties: {
          titulo: { type: "string", minLength: 3, maxLength: 100, example: "Projetor sem HDMI" },
          descricao: { type: "string", maxLength: 1000, example: "O cabo HDMI da sala não funciona." },
          categoria: { type: "string", example: "Projetor" },
          local: { $ref: "#/components/schemas/Local" },
        },
      },
      NovoReporteComFoto: {
        type: "object",
        required: ["titulo", "categoria", "local[bloco]", "local[piso]"],
        description: "Os campos de `local` enviam-se como `local[bloco]`, `local[piso]` e `local[sala]`.",
        properties: {
          titulo: { type: "string", minLength: 3, maxLength: 100 },
          descricao: { type: "string", maxLength: 1000 },
          categoria: { type: "string", example: "Projetor" },
          "local[bloco]": { type: "string", example: "A" },
          "local[piso]": { type: "integer" },
          "local[sala]": { type: "string", maxLength: 30, example: "A.2.5" },
          foto: { type: "string", format: "binary", description: "JPG, PNG ou WebP, até 5 MB" },
        },
      },
    },
  },
  paths: {
    "/api/health": {
      get: {
        tags: ["Sistema"],
        summary: "Estado da API e da ligação à base de dados",
        responses: {
          200: respostaSaude("A API está a funcionar", "ok", "ligada"),
          503: respostaSaude("A base de dados não está ligada", "indisponivel", "desligada"),
        },
      },
    },
    "/api/auth/registo": {
      post: {
        tags: ["Autenticação"],
        summary: "Cria uma conta de membro",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nome", "email", "password"],
                properties: {
                  nome: { type: "string", minLength: 2, maxLength: 80, example: "Ana Costa" },
                  email: { type: "string", example: "ana@ipvc.pt" },
                  password: { type: "string", minLength: 8, example: "segura123" },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: "Conta criada",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SessaoIniciada" } } },
          },
          400: dadosInvalidos,
          409: erro("Já existe uma conta com este email"),
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Autenticação"],
        summary: "Inicia sessão",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: { email: { type: "string" }, password: { type: "string" } },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Sessão iniciada",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SessaoIniciada" } } },
          },
          400: dadosInvalidos,
          401: erro("Email ou palavra-passe incorretos"),
        },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Autenticação"],
        summary: "Dados do utilizador autenticado",
        security: seguranca,
        responses: {
          200: {
            description: "Utilizador autenticado",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    utilizador: { $ref: "#/components/schemas/Utilizador" },
                    estatisticas: {
                      type: "object",
                      properties: {
                        reportadas: { type: "integer", description: "Reportes criados pelo utilizador" },
                        votadas: { type: "integer", description: "Reportes de outras pessoas em que votou" },
                      },
                    },
                  },
                },
              },
            },
          },
          401: semSessao,
        },
      },
      patch: {
        tags: ["Autenticação"],
        summary: "Altera o nome, a palavra-passe e/ou a foto",
        description: "É sempre obrigatório enviar `passwordAtual`. A foto só entra em multipart.",
        security: seguranca,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["passwordAtual"],
                properties: {
                  nome: { type: "string" },
                  password: { type: "string", minLength: 8 },
                  passwordAtual: { type: "string" },
                },
              },
            },
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["passwordAtual"],
                properties: {
                  nome: { type: "string" },
                  password: { type: "string", minLength: 8 },
                  passwordAtual: { type: "string" },
                  foto: { type: "string", format: "binary", description: "JPG, PNG ou WebP até 5 MB" },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Perfil atualizado",
            content: {
              "application/json": {
                schema: { type: "object", properties: { utilizador: { $ref: "#/components/schemas/Utilizador" } } },
              },
            },
          },
          400: erro("Dados inválidos, palavra-passe atual errada ou nada para atualizar"),
          401: semSessao,
          413: erro("A foto tem mais de 5 MB"),
          502: erro("Não foi possível guardar a foto no Cloudinary"),
          503: erro("O envio de fotos não está configurado no servidor"),
        },
      },
    },
    "/api/auth/me/confirmar": {
      post: {
        tags: ["Autenticação"],
        summary: "Confirma a palavra-passe do utilizador autenticado",
        security: seguranca,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", required: ["password"], properties: { password: { type: "string" } } },
            },
          },
        },
        responses: {
          204: { description: "Palavra-passe certa" },
          400: erro("Palavra-passe errada"),
          401: semSessao,
        },
      },
    },
    "/api/utilizadores": {
      get: {
        tags: ["Utilizadores"],
        summary: "Lista utilizadores (só técnicos)",
        security: seguranca,
        parameters: [filtro("perfil", "Filtra por perfil", { type: "string", enum: PERFIS })],
        responses: {
          200: {
            description: "Lista de utilizadores",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    total: { type: "integer" },
                    utilizadores: { type: "array", items: { $ref: "#/components/schemas/Utilizador" } },
                  },
                },
              },
            },
          },
          400: dadosInvalidos,
          401: semSessao,
          403: semPermissao,
        },
      },
    },
    "/api/utilizadores/{id}/perfil": {
      patch: {
        tags: ["Utilizadores"],
        summary: "Altera o perfil de outro utilizador (só técnicos)",
        security: seguranca,
        parameters: [parametroId("Id do utilizador")],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["perfil"],
                properties: { perfil: { type: "string", enum: PERFIS } },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Perfil alterado",
            content: {
              "application/json": {
                schema: { type: "object", properties: { utilizador: { $ref: "#/components/schemas/Utilizador" } } },
              },
            },
          },
          400: dadosInvalidos,
          401: semSessao,
          403: semPermissao,
          404: naoEncontrado,
        },
      },
    },
    "/api/reportes": {
      get: {
        tags: ["Reportes"],
        summary: "Lista reportes, com filtros, ordem e paginação",
        description:
          "Por omissão, os mais votados primeiro (em empate, o mais recente); muda-se com `ordem`. " +
          "A lista é anónima (não inclui o `autor`) e não inclui o `historico` (usar o detalhe). " +
          "Os reportes `Em Revisão` e `Rejeitado` não aparecem; só os técnicos os podem pedir, com o filtro `estado`.",
        security: segurancaOpcional,
        parameters: parametrosLista,
        responses: {
          ...respostaLista,
          403: erro("Só os técnicos veem os reportes por aprovar ou rejeitados"),
        },
      },
      post: {
        tags: ["Reportes"],
        summary: "Cria um reporte (só membros)",
        description:
          "O autor é o utilizador autenticado e o estado inicial é `Em Revisão`. Uma IA verifica o título, a descrição, a categoria, o local e a foto: sem suspeitas, o reporte passa logo a `Pendente` (público); com suspeitas, ou se a IA não responder, espera por um técnico. Os técnicos não criam reportes (403). " +
          "Os campos `estado`, `autor`, `votos` e `foto` enviados em JSON são ignorados: " +
          "para anexar uma foto usar `multipart/form-data` com o ficheiro no campo `foto` (JPG, PNG ou WebP, até 5 MB).",
        security: seguranca,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/NovoReporte" } },
            "multipart/form-data": { schema: { $ref: "#/components/schemas/NovoReporteComFoto" } },
          },
        },
        responses: {
          201: {
            description: "Reporte criado",
            content: {
              "application/json": {
                schema: { type: "object", properties: { reporte: { $ref: "#/components/schemas/ReporteCriado" } } },
              },
            },
          },
          400: erro("Dados inválidos, ou foto que não é JPG, PNG ou WebP"),
          401: semSessao,
          403: erro("Os técnicos não criam reportes"),
          413: erro("A foto tem mais de 5 MB"),
          502: erro("Não foi possível guardar a foto no Cloudinary"),
          503: erro("O envio de fotos não está configurado no servidor"),
        },
      },
    },
    "/api/reportes/meus": {
      get: {
        tags: ["Reportes"],
        summary: "Os reportes do utilizador com sessão iniciada",
        description: "A mesma lista e os mesmos filtros, mas só com os reportes do próprio utilizador.",
        security: seguranca,
        parameters: parametrosLista,
        responses: { ...respostaLista, 401: semSessao },
      },
    },
    "/api/reportes/guardados": {
      get: {
        tags: ["Reportes"],
        summary: "Os reportes que o utilizador guardou",
        description: "A mesma lista e os mesmos filtros, mas só com os reportes guardados pelo próprio utilizador.",
        security: seguranca,
        parameters: parametrosLista,
        responses: { ...respostaLista, 401: semSessao },
      },
    },
    "/api/reportes/{id}": {
      get: {
        tags: ["Reportes"],
        summary: "Detalhe de um reporte, com o histórico de estados",
        description: "O reporte é anónimo: não inclui o `autor`. No histórico, só os técnicos veem que técnico mudou o estado. Os reportes `Em Revisão` e `Rejeitado` só existem para o autor e para os técnicos (404 para os outros).",
        security: segurancaOpcional,
        parameters: [parametroId("Id do reporte")],
        responses: {
          200: {
            description: "Reporte",
            content: {
              "application/json": {
                schema: { type: "object", properties: { reporte: { $ref: "#/components/schemas/Reporte" } } },
              },
            },
          },
          400: erro("Identificador inválido"),
          404: naoEncontrado,
        },
      },
    },
    "/api/reportes/semelhantes": {
      get: {
        tags: ["Reportes"],
        summary: "Reportes abertos no mesmo local e categoria",
        description:
          "Para chamar antes de criar um reporte e sugerir votar num que já existe. " +
          "Devolve até 5 reportes por resolver (`Pendente` ou `Em Curso`), os mais votados primeiro. " +
          "`sala` é opcional e compara-se sem distinguir maiúsculas.",
        security: segurancaOpcional,
        parameters: [
          { ...parametrosLista[0], required: true },
          { ...parametrosLista[1], required: true },
          { ...filtro("categoria", "Categoria", { type: "string", example: "Projetor" }), required: true },
          filtro("sala", "Sala (opcional)", { type: "string", example: "A.2.5" }),
        ],
        responses: {
          200: {
            description: "Reportes semelhantes",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    total: { type: "integer" },
                    reportes: { type: "array", items: { $ref: "#/components/schemas/Reporte" } },
                  },
                },
              },
            },
          },
          400: erro("Falta bloco, piso ou categoria, ou algum é inválido"),
        },
      },
    },
    "/api/reportes/{id}/votos": {
      post: {
        tags: ["Reportes"],
        summary: '"Também me afeta": vota ou retira o voto',
        description:
          "Se o utilizador ainda não votou, vota; se já votou, retira o voto. " +
          "O autor já conta como o primeiro voto e não pode votar no próprio reporte.",
        security: seguranca,
        parameters: [parametroId("Id do reporte")],
        responses: {
          200: {
            description: "Voto registado ou retirado",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    totalVotos: { type: "integer", example: 24 },
                    jaVotei: { type: "boolean", example: true },
                  },
                },
              },
            },
          },
          400: erro("Identificador inválido"),
          401: semSessao,
          403: erro("O autor não pode votar no próprio reporte"),
          404: naoEncontrado,
          409: erro("O reporte está resolvido"),
        },
      },
    },
    "/api/reportes/{id}/guardar": {
      put: {
        tags: ["Reportes"],
        summary: "Guarda um reporte nos guardados do utilizador",
        description: "Cada utilizador tem os seus guardados e só ele os vê. Guardar outra vez não muda nada.",
        security: seguranca,
        parameters: [parametroId("Id do reporte")],
        responses: {
          200: {
            description: "Reporte guardado",
            content: {
              "application/json": {
                schema: { type: "object", properties: { guardado: { type: "boolean", example: true } } },
              },
            },
          },
          400: erro("Identificador inválido"),
          401: semSessao,
          403: erro("Os técnicos não guardam reportes"),
          404: naoEncontrado,
        },
      },
      delete: {
        tags: ["Reportes"],
        summary: "Retira um reporte dos guardados do utilizador",
        security: seguranca,
        parameters: [parametroId("Id do reporte")],
        responses: {
          200: {
            description: "Reporte retirado dos guardados",
            content: {
              "application/json": {
                schema: { type: "object", properties: { guardado: { type: "boolean", example: false } } },
              },
            },
          },
          400: erro("Identificador inválido"),
          401: semSessao,
        },
      },
    },
    "/api/reportes/{id}/estado": {
      patch: {
        tags: ["Reportes"],
        summary: "Muda o estado de um reporte (só técnicos)",
        description:
          "Mudanças permitidas: Em Revisão → Pendente (aprovar), Em Revisão ou Pendente → Rejeitado, Pendente → Em Curso e Em Curso → Resolvido. " +
          "Para voltar atrás: Resolvido → Em Curso (reabrir), Em Curso → Pendente e Rejeitado → Em Revisão. Nestas, a `nota` com o motivo é obrigatória. Cada mudança fica registada no histórico.",
        security: seguranca,
        parameters: [parametroId("Id do reporte")],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["estado"],
                properties: {
                  estado: { type: "string", enum: Reporte.ESTADOS },
                  nota: { type: "string", maxLength: 300, example: "A verificar com a manutenção" },
                },
              },
            },
          },
        },
        responses: {
          200: respostaReporte("Reporte com o estado e o histórico atualizados"),
          400: erro("Estado inválido, mudança não permitida ou falta o motivo para voltar atrás"),
          401: semSessao,
          403: semPermissao,
          404: naoEncontrado,
          409: erro("O estado mudou entretanto"),
        },
      },
    },
    "/api/campus": {
      get: {
        tags: ["Campus"],
        summary: "Categorias, blocos, pisos e salas",
        responses: { 200: respostaCampus("Opções do campus") },
      },
    },
    "/api/campus/{tipo}": {
      post: {
        tags: ["Campus"],
        summary: "Adiciona uma opção (só técnicos)",
        security: seguranca,
        parameters: [parametroTipo],
        requestBody: corpoOpcao,
        responses: {
          201: respostaCampus("Opção adicionada"),
          400: dadosInvalidos,
          401: semSessao,
          403: semPermissao,
          404: naoEncontrado,
          409: erro("A opção já existe, ou as opções mudaram entretanto"),
        },
      },
    },
    "/api/campus/{tipo}/{id}": {
      patch: {
        tags: ["Campus"],
        summary: "Muda uma opção (só técnicos)",
        description: "Os reportes que a usam passam a ter o valor novo. Num bloco, `pisos` é opcional.",
        security: seguranca,
        parameters: [parametroTipo, parametroId("Id da opção")],
        requestBody: corpoOpcao,
        responses: {
          200: respostaCampus("Opção alterada"),
          400: dadosInvalidos,
          401: semSessao,
          403: semPermissao,
          404: naoEncontrado,
          409: erro("A opção já existe, ou as opções mudaram entretanto"),
        },
      },
      delete: {
        tags: ["Campus"],
        summary: "Remove uma opção (só técnicos)",
        description: "Os reportes que a usam ficam como estão. Remover um bloco remove também os seus pisos e salas; remover um piso, as suas salas.",
        security: seguranca,
        parameters: [parametroTipo, parametroId("Id da opção")],
        responses: {
          200: respostaCampus("Opção removida"),
          401: semSessao,
          403: semPermissao,
          404: naoEncontrado,
          409: erro("É a última categoria, o último bloco ou o último piso do bloco, ou as opções mudaram entretanto"),
        },
      },
    },
    "/api/notificacoes": {
      get: {
        tags: ["Notificações"],
        summary: "As 50 notificações mais recentes do utilizador",
        description: "As novas chegam também em tempo real, pelo Socket.IO (evento `notificacao`).",
        security: seguranca,
        responses: {
          200: {
            description: "Notificações, da mais recente para a mais antiga",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    notificacoes: { type: "array", items: { $ref: "#/components/schemas/Notificacao" } },
                  },
                },
              },
            },
          },
          401: semSessao,
        },
      },
    },
    "/api/notificacoes/lidas": {
      patch: {
        tags: ["Notificações"],
        summary: "Marca todas as notificações do utilizador como lidas",
        security: seguranca,
        responses: { 204: { description: "Marcadas como lidas" }, 401: semSessao },
      },
    },
    "/api/notificacoes/{id}/lida": {
      patch: {
        tags: ["Notificações"],
        summary: "Marca uma notificação como lida",
        security: seguranca,
        parameters: [parametroId("Id da notificação")],
        responses: {
          200: {
            description: "Notificação marcada como lida",
            content: {
              "application/json": {
                schema: { type: "object", properties: { notificacao: { $ref: "#/components/schemas/Notificacao" } } },
              },
            },
          },
          400: erro("Identificador inválido"),
          401: semSessao,
          404: erro("Notificação não encontrada"),
        },
      },
    },
  },
};
