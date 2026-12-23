const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "segredo-de-teste";

const app = require("../src/app");
const Campus = require("../src/models/Campus");
const User = require("../src/models/User");
const Reporte = require("../src/models/Reporte");
const { gerarToken } = require("../src/utils/token");

let mongo;
let membro;
const tokens = {};

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await mongoose.connect(uri, { dbName: "fixmycampus_teste_campus" });
  await Promise.all([User.init(), Reporte.init()]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Reporte.deleteMany({}), Campus.deleteMany({})]);
  membro = await User.create({ nome: "Ana Costa", email: "ana@exemplo.pt", password: "segura123" });
  const tecnico = await User.create({
    nome: "João Técnico",
    email: "tecnico@exemplo.pt",
    password: "segura123",
    perfil: "tecnico",
  });
  tokens.membro = `Bearer ${gerarToken(membro)}`;
  tokens.tecnico = `Bearer ${gerarToken(tecnico)}`;
});

const ler = async () => (await request(app).get("/api/campus")).body.campus;
const pisosDe = (campus, bloco) => campus.pisos.filter((p) => p.bloco === bloco).map((p) => p.numero);
const pedir = (metodo, rota, corpo, token = tokens.tecnico) =>
  request(app)[metodo](`/api/campus/${rota}`).set("Authorization", token).send(corpo);
const criarReporte = (local, extra = {}) =>
  Reporte.create({ titulo: "Avaria", categoria: "Projetor", local, autor: membro._id, estado: "Pendente", ...extra });
const reportar = (corpo) =>
  request(app)
    .post("/api/reportes")
    .set("Authorization", tokens.membro)
    .send({ titulo: "Avaria nova", categoria: "Projetor", local: { bloco: "A", piso: 2 }, ...corpo });

describe("campus", () => {
  it("começa com os valores iniciais e com as salas dos reportes publicados, sem repetir", async () => {
    await criarReporte({ bloco: "A", piso: 2, sala: "A.2.5" });
    await criarReporte({ bloco: "A", piso: 2, sala: "a.2.5" });
    await criarReporte({ bloco: "B", piso: 1, sala: "Por aprovar" }, { estado: "Em Revisão" });
    const campus = await ler();
    assert.equal(campus.categorias.length, 7);
    assert.deepEqual(campus.blocos.map((b) => b.nome), ["A", "B", "C"]);
    for (const { nome } of campus.blocos) assert.deepEqual(pisosDe(campus, nome), [0, 1, 2, 3]);
    assert.equal(campus.salas.length, 1);
    assert.ok(campus.salas[0].id);
  });

  it("vários primeiros pedidos ao mesmo tempo criam um só campus", async () => {
    const respostas = await Promise.all([1, 2, 3, 4].map(() => request(app).get("/api/campus")));
    assert.ok(respostas.every((r) => r.status === 200));
    assert.equal(await Campus.countDocuments(), 1);
  });

  it("só os técnicos podem mudar", async () => {
    assert.equal((await request(app).post("/api/campus/blocos").send({ nome: "D" })).status, 401);
    const { blocos } = await ler();
    assert.equal((await pedir("post", "blocos", { nome: "D" }, tokens.membro)).status, 403);
    assert.equal((await pedir("patch", `blocos/${blocos[0].id}`, { nome: "D" }, tokens.membro)).status, 403);
    assert.equal((await pedir("delete", `blocos/${blocos[0].id}`, {}, tokens.membro)).status, 403);
  });

  it("uma categoria, um bloco e um piso novos podem usar-se logo num reporte", async () => {
    const corpo = { categoria: "Elevador", local: { bloco: "D", piso: -1 } };
    assert.equal((await reportar(corpo)).status, 400);
    assert.equal((await pedir("post", "categorias", { nome: " Elevador " })).status, 201);
    assert.equal((await pedir("post", "blocos", { nome: "D", pisos: 2 })).status, 201);
    assert.equal((await pedir("post", "pisos", { numero: -1, bloco: "D" })).status, 201);
    assert.equal((await reportar(corpo)).status, 201);
    const lista = await request(app).get("/api/reportes").query({ categoria: "Elevador", bloco: "D", piso: -1 });
    assert.equal(lista.status, 200);
  });

  it("cada bloco tem os seus pisos", async () => {
    const { status, body } = await pedir("post", "blocos", { nome: "D", pisos: 2 });
    assert.equal(status, 201);
    assert.deepEqual(pisosDe(body.campus, "D"), [0, 1]);
    for (const pisos of [undefined, 0, 52, 1.5, "2"]) {
      assert.equal((await pedir("post", "blocos", { nome: "E", pisos })).status, 400);
    }
    assert.equal((await reportar({ local: { bloco: "D", piso: 3 } })).status, 400);
    assert.equal((await reportar({ local: { bloco: "D", piso: 1 } })).status, 201);
    assert.equal((await reportar({ local: { bloco: "A", piso: 3 } })).status, 201);
    const listar = (query) => request(app).get("/api/reportes").query(query);
    assert.equal((await listar({ bloco: "D", piso: 3 })).status, 400);
    assert.equal((await listar({ piso: 3 })).status, 200);
    assert.equal((await pedir("post", "salas", { nome: "X", bloco: "D", piso: 3 })).status, 400);

    // Mudar ou remover um piso não mexe nos outros blocos.
    const naoMuda = await criarReporte({ bloco: "A", piso: 1 });
    const muda = await criarReporte({ bloco: "D", piso: 1 });
    await pedir("post", "salas", { nome: "A.1.1", bloco: "A", piso: 1 });
    const doD = body.campus.pisos.filter((p) => p.bloco === "D");
    const depois = (await pedir("patch", `pisos/${doD[1].id}`, { numero: 3 })).body.campus;
    assert.deepEqual([pisosDe(depois, "D"), pisosDe(depois, "A")], [[0, 3], [0, 1, 2, 3]]);
    assert.equal((await Reporte.findById(naoMuda.id)).local.piso, 1);
    assert.equal((await Reporte.findById(muda.id)).local.piso, 3);
    const fim = (await pedir("delete", `pisos/${doD[1].id}`)).body.campus;
    assert.deepEqual([pisosDe(fim, "D"), fim.salas.length], [[0], 1]);
    assert.equal((await pedir("delete", `pisos/${doD[0].id}`)).status, 409);
  });

  it("mudar o número de pisos de um bloco acrescenta ou remove os de cima, com as suas salas", async () => {
    await pedir("post", "pisos", { numero: -1, bloco: "A" });
    await pedir("post", "salas", { nome: "A.3.1", bloco: "A", piso: 3 });
    await pedir("post", "salas", { nome: "B.3.1", bloco: "B", piso: 3 });
    const { id } = (await ler()).blocos[0];
    const mudar = (corpo) => pedir("patch", `blocos/${id}`, corpo);
    const mais = (await mudar({ nome: "Central", pisos: 6 })).body.campus;
    assert.deepEqual(pisosDe(mais, "Central").sort((a, b) => a - b), [-1, 0, 1, 2, 3, 4]);
    assert.equal(mais.salas.length, 2);
    const menos = (await mudar({ nome: "Central", pisos: 2 })).body.campus;
    assert.deepEqual(pisosDe(menos, "Central").sort((a, b) => a - b), [-1, 0]);
    assert.deepEqual(pisosDe(menos, "B"), [0, 1, 2, 3]);
    assert.deepEqual(menos.salas.map((s) => s.nome), ["B.3.1"]);
    for (const pisos of [0, 1.5, "3", 56, 57]) assert.equal((await mudar({ nome: "Central", pisos })).status, 400);
    assert.equal(pisosDe(await ler(), "Central").length, 2);
  });

  it("os pisos antes comuns a todos os blocos passam para cada um", async () => {
    await Campus.collection.insertOne({
      _id: "campus",
      __v: 0,
      categorias: [],
      blocos: [{ nome: "A" }, { nome: "B" }],
      pisos: [{ numero: 0 }, { numero: 4 }],
      salas: [],
    });
    await Promise.all([ler(), ler(), ler()]);
    const campus = await ler();
    assert.deepEqual([pisosDe(campus, "A"), pisosDe(campus, "B"), campus.pisos.length], [[0, 4], [0, 4], 4]);
  });

  it("mudar o nome atualiza os reportes e as salas, e mantém o ícone", async () => {
    const reporte = await criarReporte({ bloco: "A", piso: 2, sala: "a.2.5" });
    const outro = await criarReporte({ bloco: "B", piso: 1, sala: "A.2.5" }, { categoria: "Porta" });
    const campus = await ler();
    const id = (tipo, teste) => campus[tipo].find(teste).id;

    const sala = id("salas", (s) => s.bloco === "A");
    assert.equal((await pedir("patch", `salas/${sala}`, { nome: "Auditório" })).status, 200);
    await pedir("patch", `categorias/${id("categorias", (c) => c.nome === "Projetor")}`, { nome: "Videoprojetor" });
    await pedir("patch", `blocos/${id("blocos", (b) => b.nome === "A")}`, { nome: "Central" });
    const { body } = await pedir("patch", `pisos/${id("pisos", (p) => p.bloco === "A" && p.numero === 2)}`, { numero: 5 });

    const nova = body.campus.salas.find((s) => s.id === sala);
    assert.deepEqual([nova.nome, nova.bloco, nova.piso], ["Auditório", "Central", 5]);
    assert.equal(body.campus.categorias.find((c) => c.nome === "Videoprojetor").icone, "projetor");

    const mudado = await Reporte.findById(reporte.id);
    assert.equal(mudado.categoria, "Videoprojetor");
    assert.deepEqual([mudado.local.bloco, mudado.local.piso, mudado.local.sala], ["Central", 5, "Auditório"]);
    assert.equal(+mudado.updatedAt, +reporte.updatedAt);
    const igual = await Reporte.findById(outro.id);
    assert.deepEqual([igual.categoria, igual.local.bloco, igual.local.sala], ["Porta", "B", "A.2.5"]);
  });

  it("não aceita repetidos nem valores inválidos, mas deixa mudar só as maiúsculas", async () => {
    const { categorias, pisos } = await ler();
    assert.equal((await pedir("post", "categorias", { nome: "porta" })).status, 409);
    assert.equal((await pedir("patch", `pisos/${pisos[0].id}`, { numero: 1 })).status, 409);
    assert.equal((await pedir("patch", `categorias/${categorias[0].id}`, { nome: "WI-FI" })).status, 200);
    assert.equal((await pedir("post", "categorias", { nome: "  " })).status, 400);
    assert.equal((await pedir("post", "categorias", { nome: { $ne: 1 } })).status, 400);
    assert.equal((await pedir("post", "categorias", { nome: "x".repeat(31) })).status, 400);
    assert.equal((await pedir("post", "pisos", { numero: 1.5, bloco: "A" })).status, 400);
    assert.equal((await pedir("post", "pisos", { numero: 99, bloco: "A" })).status, 400);
    assert.equal((await pedir("post", "pisos", { numero: 9, bloco: "Z" })).status, 400);
    assert.equal((await pedir("post", "salas", { nome: "X", bloco: "Z", piso: 1 })).status, 400);
    assert.equal((await pedir("post", "outros", { nome: "X" })).status, 404);
    assert.equal((await pedir("patch", "blocos/abc", { nome: "X" })).status, 404);
  });

  it("a mesma sala pode existir noutro piso", async () => {
    assert.equal((await pedir("post", "salas", { nome: "WC", bloco: "A", piso: 1 })).status, 201);
    assert.equal((await pedir("post", "salas", { nome: "WC", bloco: "A", piso: 2 })).status, 201);
    assert.equal((await pedir("post", "salas", { nome: "wc", bloco: "A", piso: 2 })).status, 409);
  });

  it("remover um bloco tira as suas salas e deixa os reportes como estão", async () => {
    const reporte = await criarReporte({ bloco: "A", piso: 2, sala: "A.2.5" });
    const { blocos } = await ler();
    const { status, body } = await pedir("delete", `blocos/${blocos[0].id}`);
    assert.equal(status, 200);
    assert.deepEqual(body.campus.blocos.map((b) => b.nome), ["B", "C"]);
    assert.deepEqual(body.campus.salas, []);
    assert.deepEqual(pisosDe(body.campus, "A"), []);
    assert.equal((await request(app).get(`/api/reportes/${reporte.id}`)).body.reporte.local.bloco, "A");
    assert.equal((await reportar({})).status, 400);

    await pedir("delete", `blocos/${blocos[1].id}`);
    assert.equal((await pedir("delete", `blocos/${blocos[2].id}`)).status, 409);
  });
});
