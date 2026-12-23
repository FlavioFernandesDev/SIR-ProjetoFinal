const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const mongoose = require("mongoose");
const request = require("supertest");
const { io: ligar } = require("socket.io-client");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "segredo-de-teste";

const app = require("../src/app");
const User = require("../src/models/User");
const Reporte = require("../src/models/Reporte");
const Notificacao = require("../src/models/Notificacao");
const { iniciarTempoReal } = require("../src/config/tempoReal");
const { gerarToken } = require("../src/utils/token");

let mongo;
let io;
let url;
let tokens;
let reporte;

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await mongoose.connect(uri, { dbName: "fixmycampus_teste_notificacoes" });
  await Promise.all([User.init(), Reporte.init(), Notificacao.init()]);
  const servidor = http.createServer(app);
  io = iniciarTempoReal(servidor);
  servidor.listen(0);
  await once(servidor, "listening");
  url = `http://localhost:${servidor.address().port}`;
});

after(async () => {
  await io.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Reporte.deleteMany({}), Notificacao.deleteMany({})]);
  const [autor, guardou, alheio, tecnico] = await User.create(
    ["autor", "guardou", "alheio", "tecnico"].map((nome) => ({
      nome,
      email: `${nome}@exemplo.pt`,
      password: "segura123",
      perfil: nome === "tecnico" ? "tecnico" : "membro",
    })),
    { ordered: true }
  );
  tokens = Object.fromEntries(Object.entries({ autor, guardou, alheio, tecnico }).map(([n, u]) => [n, gerarToken(u)]));
  reporte = await Reporte.create({
    titulo: "Projetor sem HDMI",
    estado: "Pendente",
    categoria: "Projetor",
    local: { bloco: "A", piso: 2 },
    autor: autor._id,
  });
  // O autor também guardou o seu: mesmo assim só recebe uma.
  await User.updateMany({ _id: { $in: [autor._id, guardou._id] } }, { $set: { guardados: [reporte._id] } });
});

const pedir = (metodo, caminho, quem) =>
  request(app)[metodo](`/api${caminho}`).set("Authorization", `Bearer ${tokens[quem]}`);
const mudar = async (estado) => {
  const res = await pedir("patch", `/reportes/${reporte.id}/estado`, "tecnico").send({ estado });
  assert.equal(res.status, 200);
};
const lista = async (quem) => (await pedir("get", "/notificacoes", quem)).body.notificacoes;

describe("notificações", () => {
  it("exigem sessão iniciada", async () => {
    assert.equal((await request(app).get("/api/notificacoes")).status, 401);
  });

  it("o autor e quem guardou recebem uma por mudança; os outros nenhuma", async () => {
    await mudar("Em Curso");
    await mudar("Resolvido");
    for (const quem of ["autor", "guardou"]) {
      const recebidas = await lista(quem);
      assert.deepEqual(
        recebidas.map((n) => n.estado),
        ["Resolvido", "Em Curso"]
      );
      assert.equal(recebidas[0].titulo, "Projetor sem HDMI");
      assert.equal(recebidas[0].reporte, reporte.id);
      assert.equal(recebidas[0].lida, false);
      assert.equal(recebidas[0].utilizador, undefined);
    }
    assert.deepEqual(await lista("alheio"), []);
    assert.deepEqual(await lista("tecnico"), []);
  });

  it("quem retirou dos guardados deixa de receber", async () => {
    await pedir("delete", `/reportes/${reporte.id}/guardar`, "guardou");
    await mudar("Em Curso");
    assert.deepEqual(await lista("guardou"), []);
  });

  it("cada um só marca as suas como lidas", async () => {
    await mudar("Em Curso");
    await mudar("Resolvido");
    const [n] = await lista("autor");
    assert.equal((await pedir("patch", `/notificacoes/${n.id}/lida`, "guardou")).status, 404);
    assert.equal((await pedir("patch", `/notificacoes/${n.id}/lida`, "autor")).body.notificacao.lida, true);
    assert.equal((await lista("autor")).filter((x) => !x.lida).length, 1);

    assert.equal((await pedir("patch", "/notificacoes/lidas", "autor")).status, 204);
    assert.equal((await lista("autor")).filter((x) => !x.lida).length, 0);
    assert.equal((await lista("guardou")).filter((x) => !x.lida).length, 2);
  });

  it("chegam em tempo real, só a quem dizem respeito", async () => {
    const abrir = (quem) =>
      ligar(url, { path: "/api/socket.io", auth: { token: tokens[quem] }, forceNew: true, reconnection: false });
    const [guardou, alheio] = [abrir("guardou"), abrir("alheio")];
    try {
      await Promise.all([once(guardou, "connect"), once(alheio, "connect")]);
      let recebeuAlheio = false;
      alheio.on("notificacao", () => (recebeuAlheio = true));
      const chegou = once(guardou, "notificacao");
      await mudar("Em Curso");
      const [n] = await chegou;
      assert.equal(n.estado, "Em Curso");
      assert.equal(n.id, (await lista("guardou"))[0].id);
      assert.equal(recebeuAlheio, false);
    } finally {
      guardou.close();
      alheio.close();
    }
  });

  it("ao rejeitar todos são avisados, mas só o autor pode abrir (também as notificações antigas)", async () => {
    await Reporte.updateOne({ _id: reporte._id }, { estado: "Em Revisão" });
    await mudar("Pendente");
    assert.equal((await lista("guardou"))[0].podeAbrir, true);

    const opcoes = { path: "/api/socket.io", forceNew: true, reconnection: false };
    const sockets = ["autor", "guardou"].map((quem) => ligar(url, { ...opcoes, auth: { token: tokens[quem] } }));
    try {
      await Promise.all(sockets.map((s) => once(s, "connect")));
      const chegaram = Promise.all(sockets.map((s) => once(s, "notificacao")));
      await mudar("Rejeitado");
      assert.deepEqual(
        (await chegaram).map(([n]) => [n.estado, n.podeAbrir]),
        [
          ["Rejeitado", true],
          ["Rejeitado", false],
        ]
      );
    } finally {
      sockets.forEach((s) => s.close());
    }
    const resumo = async (quem) => (await lista(quem)).map((n) => [n.estado, n.podeAbrir]);
    assert.deepEqual(await resumo("autor"), [["Rejeitado", true], ["Pendente", true]]);
    assert.deepEqual(await resumo("guardou"), [["Rejeitado", false], ["Pendente", false]]);
  });

  it("a ligação em tempo real recusa um token inválido", async () => {
    const socket = ligar(url, { path: "/api/socket.io", auth: { token: "x" }, forceNew: true, reconnection: false });
    const [erro] = await once(socket, "connect_error");
    assert.match(erro.message, /Sessão inválida/);
    socket.close();
  });
});
