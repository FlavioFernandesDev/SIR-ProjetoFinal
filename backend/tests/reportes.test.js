const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "segredo-de-teste";

const app = require("../src/app");
const User = require("../src/models/User");
const Reporte = require("../src/models/Reporte");
const { gerarToken } = require("../src/utils/token");

let mongo;
let autor;
let token;

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  // Base de dados própria, para não colidir com os outros ficheiros de teste.
  await mongoose.connect(uri, { dbName: "fixmycampus_teste_reportes" });
  await Promise.all([User.init(), Reporte.init()]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Reporte.deleteMany({})]);
  autor = await User.create({ nome: "Ana Costa", email: "ana@exemplo.pt", password: "segura123" });
  token = gerarToken(autor);
});

const novo = (extra = {}) => ({
  titulo: "Projetor sem HDMI",
  descricao: "O cabo HDMI da sala não funciona.",
  categoria: "Projetor",
  local: { bloco: "A", piso: 2, sala: "A.2.5" },
  ...extra,
});

function criarNaBd(extra = {}) {
  return Reporte.create({ ...novo(), estado: "Pendente", autor: autor.id, ...extra });
}

const votantes = (n) => Array.from({ length: n }, () => new mongoose.Types.ObjectId());

describe("POST /api/reportes", () => {
  it("a descrição é opcional", async () => {
    for (const descricao of [undefined, "", "   "]) {
      const res = await request(app)
        .post("/api/reportes")
        .set("Authorization", `Bearer ${token}`)
        .send(novo({ descricao }));
      assert.equal(res.status, 201);
      assert.equal("descricao" in res.body.reporte, false);
    }
  });

  it("exige sessão iniciada", async () => {
    const res = await request(app).post("/api/reportes").send(novo());
    assert.equal(res.status, 401);
  });

  it("cria um reporte por aprovar com o utilizador como autor e o primeiro item do histórico", async () => {
    const res = await request(app).post("/api/reportes").set("Authorization", `Bearer ${token}`).send(novo());

    assert.equal(res.status, 201);
    const { reporte } = res.body;
    assert.equal(reporte.titulo, "Projetor sem HDMI");
    assert.equal(reporte.estado, "Em Revisão");
    // O autor conta como o primeiro voto.
    assert.equal(reporte.totalVotos, 1);
    assert.deepEqual(reporte.local, { bloco: "A", piso: 2, sala: "A.2.5" });
    assert.equal(reporte.autor.nome, "Ana Costa");
    assert.equal(reporte.autor.email, undefined);
    assert.equal(reporte.votos, undefined);
    assert.equal(reporte.historico.length, 1);
    assert.equal(reporte.historico[0].estado, "Em Revisão");
    assert.equal(reporte.historico[0].por.nome, "Ana Costa");

    assert.equal(await Reporte.countDocuments(), 1);
  });

  it("ignora estado, autor e votos enviados pelo cliente", async () => {
    const outro = await User.create({ nome: "Rui", email: "rui@exemplo.pt", password: "segura123" });
    const res = await request(app)
      .post("/api/reportes")
      .set("Authorization", `Bearer ${token}`)
      .send(novo({ estado: "Resolvido", autor: outro.id, votos: votantes(5), totalVotos: 99 }));

    assert.equal(res.status, 201);
    assert.equal(res.body.reporte.estado, "Em Revisão");
    assert.equal(res.body.reporte.autor.id, autor.id);
    assert.equal(res.body.reporte.totalVotos, 1);
  });

  it("valida os campos", async () => {
    const casos = [
      [novo({ titulo: "" }), /título/],
      [novo({ titulo: "ab" }), /título/],
      [novo({ categoria: "Elevador" }), /categoria/],
      [novo({ categoria: undefined }), /categoria/],
      [novo({ local: { bloco: "Z", piso: 1 } }), /bloco/],
      [novo({ local: { piso: 1 } }), /bloco/],
      [novo({ local: { bloco: "A", piso: 7 } }), /piso/],
      [novo({ local: { bloco: "A", piso: 1.5 } }), /piso/],
      [novo({ local: { bloco: "A", piso: "alto" } }), /piso/],
      [novo({ local: { bloco: "A" } }), /piso/],
      [novo({ local: "A.2.5" }), /bloco/],
      [novo({ titulo: { $gt: "" } }), /título/],
    ];

    for (const [corpo, esperado] of casos) {
      const res = await request(app).post("/api/reportes").set("Authorization", `Bearer ${token}`).send(corpo);
      assert.equal(res.status, 400, JSON.stringify(corpo));
      assert.match(res.body.erro, esperado, JSON.stringify(corpo));
    }
    assert.equal(await Reporte.countDocuments(), 0);
  });
});

describe("GET /api/reportes", () => {
  it("é público e devolve a lista vazia", async () => {
    const res = await request(app).get("/api/reportes");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { total: 0, pagina: 1, limite: 20, reportes: [] });
  });

  it("ordena por votos e, em empate, pelo mais recente", async () => {
    await criarNaBd({ titulo: "Poucos votos", votos: votantes(1) });
    await criarNaBd({ titulo: "Muitos votos", votos: votantes(5) });
    await criarNaBd({ titulo: "Sem votos antigo", createdAt: new Date("2026-01-01") });
    await criarNaBd({ titulo: "Sem votos recente", createdAt: new Date("2026-06-01") });

    const res = await request(app).get("/api/reportes");
    assert.deepEqual(
      res.body.reportes.map((r) => r.titulo),
      ["Muitos votos", "Poucos votos", "Sem votos recente", "Sem votos antigo"]
    );
    assert.deepEqual(
      res.body.reportes.map((r) => r.totalVotos),
      [5, 1, 0, 0]
    );
  });

  it("aceita vários estados e categorias e muda a ordem", async () => {
    await criarNaBd({ titulo: "Antigo", categoria: "Porta", votos: votantes(2), createdAt: new Date("2026-01-01") });
    await criarNaBd({ titulo: "Meio", categoria: "Wi-Fi", estado: "Em Curso", createdAt: new Date("2026-02-01") });
    await criarNaBd({ titulo: "Novo", estado: "Resolvido", votos: votantes(1), createdAt: new Date("2026-03-01") });
    const pedir = async (query) => (await request(app).get(`/api/reportes?${query}`)).body.reportes.map((r) => r.titulo);

    assert.deepEqual(await pedir("estado=Pendente&estado=Resolvido"), ["Antigo", "Novo"]);
    assert.deepEqual(await pedir("categoria=Wi-Fi&categoria=Porta&ordem=recentes"), ["Meio", "Antigo"]);
    assert.deepEqual(await pedir("ordem=antigos"), ["Antigo", "Meio", "Novo"]);
    assert.deepEqual(await pedir("ordem=recentes"), ["Novo", "Meio", "Antigo"]);

    const revisao = encodeURIComponent("Em Revisão");
    assert.equal((await request(app).get(`/api/reportes?estado=Pendente&estado=${revisao}`)).status, 403);
    for (const mau of ["ordem=x", "estado=Pendente&estado=x"]) {
      assert.equal((await request(app).get(`/api/reportes?${mau}`)).status, 400, mau);
    }
  });

  it("não expõe quem votou, o histórico nem o autor", async () => {
    await criarNaBd({ votos: votantes(2) });

    const res = await request(app).get("/api/reportes");
    const [reporte] = res.body.reportes;
    assert.equal(reporte.votos, undefined);
    assert.equal(reporte.historico, undefined);
    assert.equal(reporte.autor, undefined);
  });

  it("filtra por bloco, piso, estado e categoria", async () => {
    await criarNaBd({ titulo: "A2 projetor", local: { bloco: "A", piso: 2 }, categoria: "Projetor" });
    await criarNaBd({ titulo: "A0 wifi", local: { bloco: "A", piso: 0 }, categoria: "Wi-Fi" });
    await criarNaBd({
      titulo: "B2 projetor resolvido",
      local: { bloco: "B", piso: 2 },
      categoria: "Projetor",
      estado: "Resolvido",
    });
    await criarNaBd({ titulo: "C3 porta", local: { bloco: "C", piso: 3 }, categoria: "Porta", estado: "Em Curso" });

    const titulos = async (query) => {
      const res = await request(app).get("/api/reportes").query(query);
      assert.equal(res.status, 200, JSON.stringify(query));
      return res.body.reportes.map((r) => r.titulo).sort();
    };

    assert.deepEqual(await titulos({ bloco: "A" }), ["A0 wifi", "A2 projetor"]);
    assert.deepEqual(await titulos({ piso: "2" }), ["A2 projetor", "B2 projetor resolvido"]);
    assert.deepEqual(await titulos({ piso: "0" }), ["A0 wifi"]);
    assert.deepEqual(await titulos({ estado: "Resolvido" }), ["B2 projetor resolvido"]);
    assert.deepEqual(await titulos({ estado: "Em Curso" }), ["C3 porta"]);
    assert.deepEqual(await titulos({ categoria: "Projetor" }), ["A2 projetor", "B2 projetor resolvido"]);
    assert.deepEqual(await titulos({ categoria: "Projetor", piso: "2", estado: "Pendente" }), ["A2 projetor"]);
    assert.deepEqual(await titulos({ bloco: "C", categoria: "Wi-Fi" }), []);
  });

  it("pagina os resultados e devolve o total dos filtros", async () => {
    for (let i = 1; i <= 5; i++) {
      await criarNaBd({ titulo: `Reporte ${i}`, votos: votantes(i) });
    }

    const pagina1 = await request(app).get("/api/reportes").query({ limite: 2 });
    assert.equal(pagina1.body.total, 5);
    assert.equal(pagina1.body.pagina, 1);
    assert.equal(pagina1.body.limite, 2);
    assert.deepEqual(
      pagina1.body.reportes.map((r) => r.titulo),
      ["Reporte 5", "Reporte 4"]
    );

    const pagina3 = await request(app).get("/api/reportes").query({ limite: 2, pagina: 3 });
    assert.deepEqual(
      pagina3.body.reportes.map((r) => r.titulo),
      ["Reporte 1"]
    );
  });

  it("recusa filtros e paginação inválidos", async () => {
    const invalidos = [
      "bloco=Z",
      "bloco=A&bloco=B",
      "piso=9",
      "piso=-1",
      "piso=abc",
      "piso=1.5",
      "estado=Fechado",
      "categoria=Elevador",
      "pagina=0",
      "limite=0",
      "limite=1000",
      "limite=abc",
    ];

    for (const query of invalidos) {
      const res = await request(app).get(`/api/reportes?${query}`);
      assert.equal(res.status, 400, query);
      assert.ok(res.body.erro, query);
    }
  });

  it("não interpreta operadores do MongoDB vindos na query", async () => {
    await criarNaBd({ titulo: "No bloco A", local: { bloco: "A", piso: 1 } });
    await criarNaBd({ titulo: "No bloco B", local: { bloco: "B", piso: 1 } });

    // O parâmetro `bloco[$ne]` não é `bloco`: é ignorado e nunca vira o operador $ne.
    const res = await request(app).get("/api/reportes?bloco[$ne]=A");
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 2);
  });
});

describe("GET /api/reportes/:id", () => {
  it("devolve o reporte com o histórico, mas sem o autor", async () => {
    const tecnico = await User.create({
      nome: "João Técnico",
      email: "tecnico@exemplo.pt",
      password: "segura123",
      perfil: "tecnico",
    });
    const reporte = await criarNaBd({
      votos: votantes(3),
      historico: [
        { estado: "Pendente", por: autor.id, nota: "Reporte criado" },
        { estado: "Em Curso", por: tecnico.id, nota: "A ver" },
      ],
    });

    const res = await request(app).get(`/api/reportes/${reporte.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.reporte.id, reporte.id);
    assert.equal(res.body.reporte.totalVotos, 3);
    assert.equal(res.body.reporte.votos, undefined);
    assert.equal(res.body.reporte.autor, undefined);
    assert.deepEqual(
      res.body.reporte.historico.map((h) => h.estado),
      ["Pendente", "Em Curso"]
    );
    // O reporte é anónimo: sem sessão de técnico, o histórico não diz quem mudou o estado.
    assert.equal(res.body.reporte.historico[0].por, undefined);
    assert.equal(res.body.reporte.historico[1].por, undefined);
  });

  it("devolve 404 para um reporte que não existe e 400 para um id inválido", async () => {
    const inexistente = await request(app).get(`/api/reportes/${new mongoose.Types.ObjectId()}`);
    assert.equal(inexistente.status, 404);

    const invalido = await request(app).get("/api/reportes/nao-e-um-id");
    assert.equal(invalido.status, 400);
  });
});

describe("GET /api/reportes/meus", () => {
  it("exige sessão iniciada", async () => {
    const res = await request(app).get("/api/reportes/meus");
    assert.equal(res.status, 401);
  });

  it("devolve só os reportes de quem tem sessão iniciada", async () => {
    const outro = await User.create({ nome: "Rui", email: "rui@exemplo.pt", password: "segura123" });
    await criarNaBd({ titulo: "Meu reporte" });
    await criarNaBd({ titulo: "Reporte do Rui", autor: outro.id });

    const res = await request(app).get("/api/reportes/meus").set("Authorization", `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1);
    assert.deepEqual(
      res.body.reportes.map((r) => r.titulo),
      ["Meu reporte"]
    );
  });

  it("aceita os mesmos filtros da lista", async () => {
    await criarNaBd({ titulo: "Pendente", estado: "Pendente" });
    await criarNaBd({ titulo: "Resolvido", estado: "Resolvido" });

    const res = await request(app)
      .get("/api/reportes/meus")
      .query({ estado: "Resolvido" })
      .set("Authorization", `Bearer ${token}`);
    assert.deepEqual(
      res.body.reportes.map((r) => r.titulo),
      ["Resolvido"]
    );
  });
});

describe("Swagger", () => {
  it("serve a especificação OpenAPI com as rotas dos reportes", async () => {
    const res = await request(app).get("/api-docs.json");
    assert.equal(res.status, 200);
    assert.equal(res.body.openapi, "3.0.3");
    assert.ok(res.body.paths["/api/reportes"].get);
    assert.ok(res.body.paths["/api/reportes"].post);
    assert.ok(res.body.paths["/api/reportes/meus"].get);
    assert.ok(res.body.paths["/api/reportes/{id}"].get);
    assert.ok(res.body.paths["/api/reportes/semelhantes"].get);
    assert.ok(res.body.paths["/api/reportes/{id}/votos"].post);
    assert.ok(res.body.paths["/api/reportes/{id}/estado"].patch);
  });

  it("serve a página /api-docs", async () => {
    const res = await request(app).get("/api-docs/");
    assert.equal(res.status, 200);
    assert.match(res.headers["content-type"], /html/);
  });
});
