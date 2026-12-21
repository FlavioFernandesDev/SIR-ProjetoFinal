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
let ana;
let rui;
let tecnico;
let reporte;
let outro;

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  // Base de dados própria, para não colidir com os outros ficheiros de teste.
  await mongoose.connect(uri, { dbName: "fixmycampus_teste_guardados" });
  await Promise.all([User.init(), Reporte.init()]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

const criarReporte = (titulo) =>
  Reporte.create({
    titulo,
    estado: "Pendente",
    descricao: "Não funciona desde ontem.",
    categoria: "Projetor",
    local: { bloco: "A", piso: 2 },
    autor: new mongoose.Types.ObjectId(),
  });

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Reporte.deleteMany({})]);
  const utilizadores = await User.create([
    { nome: "Ana Costa", email: "ana@exemplo.pt", password: "segura123" },
    { nome: "Rui Silva", email: "rui@exemplo.pt", password: "segura123" },
    { nome: "Tiago Técnico", email: "tiago@exemplo.pt", password: "segura123", perfil: "tecnico" },
  ]);
  [ana, rui, tecnico] = utilizadores.map((u) => `Bearer ${gerarToken(u)}`);
  [reporte, outro] = await Promise.all([criarReporte("Projetor sem HDMI"), criarReporte("Projetor sem luz")]);
});

const pedir = (metodo, caminho, token) => {
  const pedido = request(app)[metodo](`/api/reportes${caminho}`);
  return token ? pedido.set("Authorization", token) : pedido;
};
const titulos = (res) => res.body.reportes.map((r) => r.titulo);

describe("guardados", () => {
  it("exigem sessão iniciada", async () => {
    for (const [metodo, caminho] of [
      ["get", "/guardados"],
      ["put", `/${reporte.id}/guardar`],
      ["delete", `/${reporte.id}/guardar`],
    ]) {
      assert.equal((await pedir(metodo, caminho)).status, 401);
    }
  });

  it("cada utilizador só vê o que ele próprio guardou", async () => {
    const res = await pedir("put", `/${reporte.id}/guardar`, ana);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { guardado: true });
    await pedir("put", `/${outro.id}/guardar`, rui);

    assert.deepEqual(titulos(await pedir("get", "/guardados", ana)), ["Projetor sem HDMI"]);
    assert.deepEqual(titulos(await pedir("get", "/guardados", rui)), ["Projetor sem luz"]);
  });

  it("guardar duas vezes não repete e retirar tira da lista", async () => {
    await pedir("put", `/${reporte.id}/guardar`, ana);
    await pedir("put", `/${reporte.id}/guardar`, ana);
    assert.equal((await pedir("get", "/guardados", ana)).body.total, 1);

    const res = await pedir("delete", `/${reporte.id}/guardar`, ana);
    assert.deepEqual(res.body, { guardado: false });
    assert.equal((await pedir("delete", `/${reporte.id}/guardar`, ana)).status, 200);
    assert.equal((await pedir("get", "/guardados", ana)).body.total, 0);
  });

  it("a lista e o detalhe dizem se está guardado, só com sessão", async () => {
    await pedir("put", `/${reporte.id}/guardar`, ana);

    const lista = (await pedir("get", "", ana)).body.reportes;
    assert.deepEqual(Object.fromEntries(lista.map((r) => [r.id, r.guardado])), { [reporte.id]: true, [outro.id]: false });
    assert.equal((await pedir("get", `/${reporte.id}`, ana)).body.reporte.guardado, true);
    assert.equal((await pedir("get", `/${reporte.id}`, rui)).body.reporte.guardado, false);
    assert.equal("guardado" in (await pedir("get", `/${reporte.id}`)).body.reporte, false);
    assert.equal("guardado" in (await pedir("get", "")).body.reportes[0], false);
  });

  it("só os técnicos veem quantas pessoas guardaram cada reporte", async () => {
    await pedir("put", `/${reporte.id}/guardar`, ana);
    await pedir("put", `/${reporte.id}/guardar`, rui);
    await pedir("put", `/${outro.id}/guardar`, rui);
    const semelhantes = "/semelhantes?bloco=A&piso=2&categoria=Projetor";
    for (const caminho of ["", semelhantes]) {
      const lista = (await pedir("get", caminho, tecnico)).body.reportes;
      assert.deepEqual(Object.fromEntries(lista.map((r) => [r.id, r.totalGuardados])), {
        [reporte.id]: 2,
        [outro.id]: 1,
      });
    }
    assert.equal((await pedir("get", `/${reporte.id}`, tecnico)).body.reporte.totalGuardados, 2);

    for (const token of [undefined, ana]) {
      for (const caminho of ["", semelhantes]) {
        const lista = (await pedir("get", caminho, token)).body.reportes;
        assert.equal(lista.length, 2);
        assert.ok(lista.every((r) => !("totalGuardados" in r)));
      }
      assert.equal("totalGuardados" in (await pedir("get", `/${reporte.id}`, token)).body.reporte, false);
    }
    await pedir("delete", `/${reporte.id}/guardar`, rui);
    await pedir("delete", `/${outro.id}/guardar`, rui);
    assert.equal((await pedir("get", `/${reporte.id}`, tecnico)).body.reporte.totalGuardados, 1);
    assert.equal((await pedir("get", `/${outro.id}`, tecnico)).body.reporte.totalGuardados, 0);
  });

  it("funciona em contas criadas antes de haver guardados", async () => {
    await User.collection.updateMany({}, { $unset: { guardados: "" } });
    assert.equal((await pedir("get", "/guardados", ana)).body.total, 0);
    assert.equal((await pedir("get", "", ana)).body.reportes[0].guardado, false);
    assert.equal((await pedir("put", `/${reporte.id}/guardar`, ana)).status, 200);
    assert.equal((await pedir("get", "/guardados", ana)).body.total, 1);
  });

  it("recusa reportes que não existem e ids inválidos", async () => {
    assert.equal((await pedir("put", `/${new mongoose.Types.ObjectId()}/guardar`, ana)).status, 404);
    assert.equal((await pedir("put", "/abc/guardar", ana)).status, 400);
    assert.equal((await pedir("delete", "/abc/guardar", ana)).status, 400);
  });

  it("os guardados não saem nos dados do utilizador", async () => {
    await pedir("put", `/${reporte.id}/guardar`, ana);
    const res = await request(app).get("/api/auth/me").set("Authorization", ana);
    assert.equal("guardados" in res.body.utilizador, false);
  });
});
