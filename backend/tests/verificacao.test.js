const { describe, it, before, after, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "segredo-de-teste";

const app = require("../src/app");
const User = require("../src/models/User");
const Reporte = require("../src/models/Reporte");
const cloudinary = require("../src/config/cloudinary");
const { gerarToken } = require("../src/utils/token");

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const POR_APROVAR = `/api/reportes?estado=${encodeURIComponent("Em Revisão")}`;

let mongo;
const tokens = {};

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await mongoose.connect(uri, { dbName: "fixmycampus_teste_verificacao" });
  await Promise.all([User.init(), Reporte.init()]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  process.env.OPENROUTER_API_KEY = "chave-de-teste";
  await Promise.all([User.deleteMany({}), Reporte.deleteMany({})]);
  for (const [nome, perfil] of [["autor", "membro"], ["membro", "membro"], ["tecnico", "tecnico"]]) {
    const u = await User.create({ nome, email: `${nome}@exemplo.pt`, password: "segura123", perfil });
    tokens[nome] = `Bearer ${gerarToken(u)}`;
  }
});

afterEach(() => {
  delete process.env.OPENROUTER_API_KEY;
  mock.restoreAll();
});

// O que a IA responde: um objeto vai como JSON; um texto vai tal e qual.
const respostaIA = (conteudo) => async () =>
  Response.json({
    choices: [{ message: { content: typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo) } }],
  });
const simularIA = (implementacao) => mock.method(globalThis, "fetch", implementacao);

const pedir = (metodo, url, quem) => {
  const pedido = request(app)[metodo](url);
  return quem ? pedido.set("Authorization", tokens[quem]) : pedido;
};

async function criar() {
  const res = await pedir("post", "/api/reportes", "autor").send({
    titulo: "Projetor sem HDMI",
    categoria: "Projetor",
    local: { bloco: "A", piso: 2, sala: "A.2.5" },
  });
  assert.equal(res.status, 201);
  return res.body.reporte;
}

const mudar = (id, estado, nota) => pedir("patch", `/api/reportes/${id}/estado`, "tecnico").send({ estado, nota });
const FLAG = { motivo: "BAD_TITLE", descricao: "O título não descreve uma avaria." };

describe("verificação com IA ao criar", () => {
  it("sem flags fica logo aprovado e público", async () => {
    simularIA(respostaIA({ flags: [] }));
    const reporte = await criar();
    assert.equal(reporte.estado, "Pendente");

    const detalhe = (await pedir("get", `/api/reportes/${reporte.id}`)).body.reporte;
    assert.deepEqual(
      detalhe.historico.map((h) => [h.estado, h.nota, h.por]),
      [
        ["Em Revisão", "Reporte criado", undefined],
        ["Pendente", "Aprovado automaticamente", undefined],
      ]
    );
  });

  it("com flags fica por aprovar e só os técnicos as veem", async () => {
    simularIA(respostaIA({ flags: [FLAG, FLAG, { motivo: "BAD_LOCATION", descricao: " " }] }));
    const reporte = await criar();
    assert.equal(reporte.estado, "Em Revisão");
    assert.equal("flags" in reporte, false);

    const esperado = [FLAG, { motivo: "BAD_LOCATION" }];
    const lista = await pedir("get", POR_APROVAR, "tecnico");
    assert.deepEqual(lista.body.reportes[0].flags, esperado);
    const detalhe = await pedir("get", `/api/reportes/${reporte.id}`, "tecnico");
    assert.deepEqual(detalhe.body.reporte.flags, esperado);

    const doAutor = await pedir("get", `/api/reportes/${reporte.id}`, "autor");
    assert.equal("flags" in doAutor.body.reporte, false);
    const meus = await pedir("get", "/api/reportes/meus", "autor");
    assert.equal("flags" in meus.body.reportes[0], false);
  });

  it("se a IA falhar ou responder mal, espera por um técnico", async () => {
    mock.method(console, "error", () => {});
    const falhas = [
      async () => {
        throw new Error("sem rede");
      },
      async () => new Response("limite", { status: 429 }),
      async () => Response.json({ error: "x" }),
      respostaIA("isto não é JSON"),
      respostaIA({}),
      respostaIA({ flags: [{ motivo: "INVENTADO", descricao: "x" }] }),
      respostaIA({ flags: [null] }),
    ];
    for (const falha of falhas) {
      simularIA(falha);
      const reporte = await criar();
      assert.equal(reporte.estado, "Em Revisão");
      assert.equal((await Reporte.findById(reporte.id)).flags.length, 0);
      mock.restoreAll();
      mock.method(console, "error", () => {});
    }
  });

  it("sem chave não chama a IA", async () => {
    delete process.env.OPENROUTER_API_KEY;
    const ia = simularIA(respostaIA({ flags: [] }));
    assert.equal((await criar()).estado, "Em Revisão");
    assert.equal(ia.mock.callCount(), 0);
  });

  it("envia a foto à IA e ignora BAD_PHOTO quando não há foto", async () => {
    mock.method(cloudinary, "enviarFoto", async () => ({ url: "https://exemplo.pt/a.png", publicId: "a" }));
    const ia = simularIA(respostaIA({ flags: [{ motivo: "BAD_PHOTO", descricao: "É um gato." }] }));
    assert.equal((await criar()).estado, "Pendente");

    const res = await pedir("post", "/api/reportes", "autor")
      .field({ titulo: "Projetor avariado", categoria: "Projetor", "local[bloco]": "A", "local[piso]": "2" })
      .attach("foto", PNG, { filename: "a.png", contentType: "image/png" });
    assert.equal(res.body.reporte.estado, "Em Revisão");

    const { messages } = JSON.parse(ia.mock.calls[1].arguments[1].body);
    const imagem = messages[1].content.find((c) => c.type === "image_url");
    assert.equal(imagem.image_url.url, `data:image/png;base64,${PNG.toString("base64")}`);
  });
});

describe("rejeitar", () => {
  it("um reporte rejeitado só o veem o autor e os técnicos, e não muda mais", async () => {
    simularIA(respostaIA({ flags: [FLAG] }));
    const { id } = await criar();
    const res = await mudar(id, "Rejeitado", "É falso");
    assert.equal(res.status, 200);
    assert.equal(res.body.reporte.historico.at(-1).nota, "É falso");

    const rejeitados = "/api/reportes?estado=Rejeitado";
    for (const quem of [undefined, "membro"]) {
      assert.equal((await pedir("get", `/api/reportes/${id}`, quem)).status, 404);
      assert.equal((await pedir("get", rejeitados, quem)).status, 403);
      assert.equal((await pedir("get", "/api/reportes", quem)).body.total, 0);
    }
    assert.equal((await pedir("get", `/api/reportes/${id}`, "autor")).status, 200);
    assert.equal((await pedir("get", rejeitados, "tecnico")).body.total, 1);
    assert.equal((await pedir("get", POR_APROVAR, "tecnico")).body.total, 0);
    assert.equal((await pedir("post", `/api/reportes/${id}/votos`, "membro")).status, 404);
    for (const estado of ["Pendente", "Em Curso"]) assert.equal((await mudar(id, estado)).status, 400);
  });

  it("também se rejeita o que a IA aprovou, e sai dos guardados dos outros", async () => {
    simularIA(respostaIA({ flags: [] }));
    const { id } = await criar();
    for (const quem of ["membro", "autor"]) await pedir("put", `/api/reportes/${id}/guardar`, quem);
    assert.equal((await pedir("get", "/api/reportes/guardados", "membro")).body.total, 1);

    assert.equal((await mudar(id, "Rejeitado")).status, 200);
    assert.equal((await pedir("get", "/api/reportes/guardados", "membro")).body.total, 0);
    assert.equal((await pedir("get", "/api/reportes/guardados", "autor")).body.total, 1);
    const semelhantes = await pedir("get", "/api/reportes/semelhantes?bloco=A&piso=2&categoria=Projetor");
    assert.equal(semelhantes.body.total, 0);
  });

  it("não se rejeita uma avaria já em curso", async () => {
    simularIA(respostaIA({ flags: [] }));
    const { id } = await criar();
    await mudar(id, "Em Curso");
    assert.equal((await mudar(id, "Rejeitado")).status, 400);
  });
});
