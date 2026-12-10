const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "segredo-de-teste";

const app = require("../src/app");
const User = require("../src/models/User");
const Reporte = require("../src/models/Reporte");
const { semear, DOMINIO_DEMO, PASSWORD_DEMO, REPORTES, UTILIZADORES } = require("../scripts/seed");

let mongo;

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  // Base de dados própria, para não colidir com os outros ficheiros de teste.
  await mongoose.connect(uri, { dbName: "fixmycampus_teste_seed" });
  await Promise.all([User.init(), Reporte.init()]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Reporte.deleteMany({})]);
});

describe("seed de dados de demonstração", () => {
  it("cria os utilizadores e os reportes de demonstração", async () => {
    const criados = await semear();

    assert.deepEqual(criados, { utilizadores: UTILIZADORES.length, reportes: REPORTES.length });
    assert.equal(await User.countDocuments({ perfil: "tecnico" }), 1);
    assert.equal(await Reporte.countDocuments(), REPORTES.length);

    const utilizadores = await User.find();
    assert.ok(utilizadores.every((u) => u.email.endsWith(`@${DOMINIO_DEMO}`)));
  });

  it("os reportes têm estados variados, histórico coerente e o voto do autor", async () => {
    await semear();
    const reportes = await Reporte.find();

    const estados = new Set(reportes.map((r) => r.estado));
    assert.deepEqual([...estados].sort(), ["Em Curso", "Pendente", "Resolvido"]);
    assert.ok(new Set(reportes.map((r) => r.local.bloco)).size === 3);

    for (const reporte of reportes) {
      // O autor conta como voto, sem votos repetidos, e o contador bate certo.
      assert.ok(reporte.votos.some((id) => id.equals(reporte.autor)), reporte.titulo);
      assert.equal(new Set(reporte.votos.map(String)).size, reporte.votos.length, reporte.titulo);
      assert.equal(reporte.totalVotos, reporte.votos.length, reporte.titulo);

      // O histórico começa em Pendente, acaba no estado atual e as datas não andam para trás nem passam de hoje.
      assert.equal(reporte.historico[0].estado, "Pendente", reporte.titulo);
      assert.equal(reporte.historico.at(-1).estado, reporte.estado, reporte.titulo);
      const datas = reporte.historico.map((h) => h.data.getTime());
      assert.deepEqual(datas, [...datas].sort((a, b) => a - b), reporte.titulo);
      assert.ok(datas.at(-1) <= Date.now(), reporte.titulo);
    }

    // Há pelo menos um reporte reaberto (Resolvido → Em Curso).
    assert.ok(
      reportes.some((r) => r.historico.some((h, i) => h.estado === "Em Curso" && r.historico[i - 1]?.estado === "Resolvido"))
    );
  });

  it("correr outra vez substitui os dados de demonstração, sem duplicar", async () => {
    await semear();
    await semear();

    assert.equal(await User.countDocuments(), UTILIZADORES.length);
    assert.equal(await Reporte.countDocuments(), REPORTES.length);
  });

  it("não toca nos dados que não são de demonstração", async () => {
    const real = await User.create({ nome: "Utilizador Real", email: "real@ipvc.pt", password: "segura123" });
    const reporteReal = await Reporte.create({
      titulo: "Reporte verdadeiro",
      descricao: "Não pode ser apagado pelo seed.",
      categoria: "Outro",
      local: { bloco: "A", piso: 0 },
      autor: real.id,
      votos: [real.id],
    });

    await semear();
    await semear();

    assert.ok(await User.findById(real.id));
    assert.ok(await Reporte.findById(reporteReal.id));
    assert.equal(await Reporte.countDocuments(), REPORTES.length + 1);
  });

  it("as contas de demonstração entram com a palavra-passe indicada e a API mostra os reportes", async () => {
    await semear();

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: `tecnico@${DOMINIO_DEMO}`, password: PASSWORD_DEMO });
    assert.equal(login.status, 200);
    assert.equal(login.body.utilizador.perfil, "tecnico");

    const lista = await request(app).get("/api/reportes");
    assert.equal(lista.body.total, REPORTES.length);
    // O mais votado vem primeiro.
    const votos = lista.body.reportes.map((r) => r.totalVotos);
    assert.deepEqual(votos, [...votos].sort((a, b) => b - a));
  });
});
