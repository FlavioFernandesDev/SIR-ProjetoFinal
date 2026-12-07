const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "segredo-de-teste";

const app = require("../src/app");
const User = require("../src/models/User");

let mongo;

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await mongoose.connect(uri);
  await User.init();
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
});

const dados = { nome: "Ana Costa", email: "Ana@Exemplo.pt", password: "segura123" };

async function registar(extra = {}) {
  return request(app).post("/api/auth/registo").send({ ...dados, ...extra });
}

async function criarTecnico() {
  await User.create({ nome: "Técnico", email: "tecnico@exemplo.pt", password: "tecnico123", perfil: "tecnico" });
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: "tecnico@exemplo.pt", password: "tecnico123" });
  return res.body.token;
}

describe("POST /api/auth/registo", () => {
  it("cria um membro e devolve token sem a palavra-passe", async () => {
    const res = await registar();
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.utilizador.email, "ana@exemplo.pt");
    assert.equal(res.body.utilizador.perfil, "membro");
    assert.equal(res.body.utilizador.password, undefined);

    const guardado = await User.findOne({ email: "ana@exemplo.pt" }).select("+password");
    assert.notEqual(guardado.password, dados.password);
  });

  it("ignora o perfil enviado no registo", async () => {
    const res = await registar({ perfil: "tecnico" });
    assert.equal(res.body.utilizador.perfil, "membro");
  });

  it("recusa email repetido", async () => {
    await registar();
    const res = await registar({ email: "ana@exemplo.pt" });
    assert.equal(res.status, 409);
  });

  it("valida os campos", async () => {
    const res = await request(app)
      .post("/api/auth/registo")
      .send({ nome: "A", email: "invalido", password: "123" });
    assert.equal(res.status, 400);
    assert.match(res.body.erro, /nome/);
    assert.match(res.body.erro, /email/);
    assert.match(res.body.erro, /palavra-passe/);
  });
});

describe("POST /api/auth/login", () => {
  it("devolve token com as credenciais certas", async () => {
    await registar();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@exemplo.pt", password: "segura123" });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  it("recusa palavra-passe errada e email inexistente com a mesma mensagem", async () => {
    await registar();
    const errada = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@exemplo.pt", password: "errada123" });
    const inexistente = await request(app)
      .post("/api/auth/login")
      .send({ email: "ninguem@exemplo.pt", password: "segura123" });
    assert.equal(errada.status, 401);
    assert.equal(inexistente.status, 401);
    assert.equal(errada.body.erro, inexistente.body.erro);
  });

  it("pede email e palavra-passe", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    assert.equal(res.status, 400);
  });
});

describe("/api/auth/me", () => {
  it("exige token", async () => {
    const res = await request(app).get("/api/auth/me");
    assert.equal(res.status, 401);
  });

  it("recusa token inválido", async () => {
    const res = await request(app).get("/api/auth/me").set("Authorization", "Bearer abc");
    assert.equal(res.status, 401);
  });

  it("devolve o utilizador autenticado", async () => {
    const { body } = await registar();
    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${body.token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.utilizador.email, "ana@exemplo.pt");
  });

  it("altera o nome e a palavra-passe", async () => {
    const { body } = await registar();
    const auth = `Bearer ${body.token}`;

    const semAtual = await request(app)
      .patch("/api/auth/me")
      .set("Authorization", auth)
      .send({ password: "nova12345" });
    assert.equal(semAtual.status, 400);

    const res = await request(app)
      .patch("/api/auth/me")
      .set("Authorization", auth)
      .send({ nome: "Ana C.", password: "nova12345", passwordAtual: "segura123" });
    assert.equal(res.status, 200);
    assert.equal(res.body.utilizador.nome, "Ana C.");

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@exemplo.pt", password: "nova12345" });
    assert.equal(login.status, 200);
  });
});

describe("palavra-passe atual em /api/auth/me", () => {
  it("sem ela não se muda o nome", async () => {
    const { body } = await registar();
    const auth = `Bearer ${body.token}`;
    const res = await request(app).patch("/api/auth/me").set("Authorization", auth).send({ nome: "Outro" });
    assert.equal(res.status, 400);
    const eu = await request(app).get("/api/auth/me").set("Authorization", auth);
    assert.equal(eu.body.utilizador.nome, body.utilizador.nome);
  });

  it("confirmar responde 204 se estiver certa, 400 se não, e exige sessão", async () => {
    const { body } = await registar();
    const confirmar = (corpo) =>
      request(app).post("/api/auth/me/confirmar").set("Authorization", `Bearer ${body.token}`).send(corpo);
    assert.equal((await confirmar({ password: "segura123" })).status, 204);
    assert.equal((await confirmar({ password: "errada123" })).status, 400);
    assert.equal((await confirmar({ password: { $ne: "" } })).status, 400);
    assert.equal((await confirmar({})).status, 400);
    assert.equal((await request(app).post("/api/auth/me/confirmar").send({ password: "segura123" })).status, 401);
  });
});

describe("/api/utilizadores", () => {
  it("só é acessível a técnicos", async () => {
    const { body } = await registar();
    const res = await request(app).get("/api/utilizadores").set("Authorization", `Bearer ${body.token}`);
    assert.equal(res.status, 403);
  });

  it("técnico lista utilizadores e promove um membro", async () => {
    const membro = (await registar()).body.utilizador;
    const token = await criarTecnico();
    const auth = `Bearer ${token}`;

    const lista = await request(app).get("/api/utilizadores?perfil=membro").set("Authorization", auth);
    assert.equal(lista.status, 200);
    assert.equal(lista.body.total, 1);

    const res = await request(app)
      .patch(`/api/utilizadores/${membro.id}/perfil`)
      .set("Authorization", auth)
      .send({ perfil: "tecnico" });
    assert.equal(res.status, 200);
    assert.equal(res.body.utilizador.perfil, "tecnico");
  });

  it("técnico não altera o próprio perfil nem aceita perfis inválidos", async () => {
    const token = await criarTecnico();
    const auth = `Bearer ${token}`;
    const eu = (await request(app).get("/api/auth/me").set("Authorization", auth)).body.utilizador;

    const proprio = await request(app)
      .patch(`/api/utilizadores/${eu.id}/perfil`)
      .set("Authorization", auth)
      .send({ perfil: "membro" });
    assert.equal(proprio.status, 400);

    const invalido = await request(app)
      .patch(`/api/utilizadores/${eu.id}/perfil`)
      .set("Authorization", auth)
      .send({ perfil: "admin" });
    assert.equal(invalido.status, 400);

    const idErrado = await request(app)
      .patch("/api/utilizadores/123/perfil")
      .set("Authorization", auth)
      .send({ perfil: "membro" });
    assert.equal(idErrado.status, 400);
  });
});
