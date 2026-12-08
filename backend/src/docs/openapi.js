const Reporte = require("../models/Reporte");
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
  filtro("bloco", "Filtra por bloco", { type: "string", enum: Reporte.BLOCOS }),
  filtro("piso", "Filtra por piso", {
    type: "integer",
    minimum: Reporte.PISO_MIN,
    maximum: Reporte.PISO_MAX,
  }),
  filtro("estado", "Filtra por estado", { type: "string", enum: Reporte.ESTADOS }),
  filtro("categoria", "Filtra por categoria", { type: "string", enum: Reporte.CATEGORIAS }),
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
    { name: "Autenticação", description: "Registo, login e perfil" },
    { name: "Utilizadores", description: "Gestão de utilizadores (só técnicos)" },
    { name: "Reportes", description: "Avarias reportadas pela comunidade" },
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
          bloco: { type: "string", enum: Reporte.BLOCOS },
          piso: { type: "integer", minimum: Reporte.PISO_MIN, maximum: Reporte.PISO_MAX, example: 2 },
          sala: { type: "string", example: "A.2.5" },
        },
      },
      EntradaHistorico: {
        type: "object",
        properties: {
          estado: { type: "string", enum: Reporte.ESTADOS },
          por: {
            type: "string",
            description: "Nome do técnico que mudou o estado. Não vem quando foi o autor do reporte.",
            example: "João Técnico",
          },
          data: { type: "string", format: "date-time" },
          nota: { type: "string", example: "Reporte criado" },
        },
      },
      Reporte: {
        type: "object",
        properties: {
          id: { type: "string" },
          titulo: { type: "string", example: "Projetor sem HDMI" },
          descricao: { type: "string", example: "O cabo HDMI da sala não funciona há duas semanas." },
          foto: { type: "string", example: "/uploads/projetor.jpg" },
          local: { $ref: "#/components/schemas/Local" },
          categoria: { type: "string", enum: Reporte.CATEGORIAS },
          estado: { type: "string", enum: Reporte.ESTADOS },
          autor: { $ref: "#/components/schemas/AutorResumo" },
          totalVotos: { type: "integer", example: 23 },
          historico: {
            type: "array",
            description: "Só vem no detalhe (`GET /api/reportes/{id}`)",
            items: { $ref: "#/components/schemas/EntradaHistorico" },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      NovoReporte: {
        type: "object",
        required: ["titulo", "descricao", "categoria", "local"],
        properties: {
          titulo: { type: "string", minLength: 3, maxLength: 100, example: "Projetor sem HDMI" },
          descricao: { type: "string", minLength: 5, maxLength: 1000, example: "O cabo HDMI da sala não funciona." },
          categoria: { type: "string", enum: Reporte.CATEGORIAS },
          local: { $ref: "#/components/schemas/Local" },
        },
      },
      NovoReporteComFoto: {
        type: "object",
        required: ["titulo", "descricao", "categoria", "local[bloco]", "local[piso]"],
        description: "Os campos de `local` enviam-se como `local[bloco]`, `local[piso]` e `local[sala]`.",
        properties: {
          titulo: { type: "string", minLength: 3, maxLength: 100 },
          descricao: { type: "string", minLength: 5, maxLength: 1000 },
          categoria: { type: "string", enum: Reporte.CATEGORIAS },
          "local[bloco]": { type: "string", enum: Reporte.BLOCOS },
          "local[piso]": { type: "integer", minimum: Reporte.PISO_MIN, maximum: Reporte.PISO_MAX },
          "local[sala]": { type: "string", example: "A.2.5" },
          foto: { type: "string", format: "binary", description: "JPG, PNG ou WebP, até 5 MB" },
        },
      },
    },
  },
  paths: {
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
                  nome: { type: "string", example: "Ana Costa" },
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
                schema: { type: "object", properties: { utilizador: { $ref: "#/components/schemas/Utilizador" } } },
              },
            },
          },
          401: semSessao,
        },
      },
      patch: {
        tags: ["Autenticação"],
        summary: "Altera o nome e/ou a palavra-passe",
        description: "Para mudar a palavra-passe é obrigatório enviar `passwordAtual`.",
        security: seguranca,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  nome: { type: "string" },
                  password: { type: "string", minLength: 8 },
                  passwordAtual: { type: "string" },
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
          400: dadosInvalidos,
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
        summary: "Lista reportes, ordenados por votos",
        description:
          "Ordenação: mais votos primeiro; em empate, o mais recente primeiro. " +
          "A lista é anónima (não inclui o `autor`) e não inclui o `historico` (usar o detalhe).",
        parameters: parametrosLista,
        responses: respostaLista,
      },
      post: {
        tags: ["Reportes"],
        summary: "Cria um reporte (qualquer utilizador autenticado)",
        description:
          "O autor é o utilizador autenticado e o estado inicial é `Pendente`. " +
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
                schema: { type: "object", properties: { reporte: { $ref: "#/components/schemas/Reporte" } } },
              },
            },
          },
          400: erro("Dados inválidos, ou foto que não é JPG, PNG ou WebP"),
          401: semSessao,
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
    "/api/reportes/{id}": {
      get: {
        tags: ["Reportes"],
        summary: "Detalhe de um reporte, com o histórico de estados",
        description: "O reporte é anónimo: não inclui o `autor`. No histórico só vem o nome dos técnicos.",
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
  },
};
