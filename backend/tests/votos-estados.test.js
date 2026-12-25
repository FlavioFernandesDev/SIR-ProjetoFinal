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
let membro;
let tecnico;
const tokens = {};

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  // Base de dados própria, para não colidir com os outros ficheiros de teste.
  await mongoose.connect(uri, { dbName: "fixmycampus_teste_votos_estados" });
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
  membro = await User.create({ nome: "Rui Silva", email: "rui@exemplo.pt", password: "segura123" });
  tecnico = await User.create({
    nome: "João Técnico",
    email: "tecnico@exemplo.pt",
    password: "segura123",
    perfil: "tecnico",
  });
  tokens.autor = `Bearer ${gerarToken(autor)}`;
  tokens.membro = `Bearer ${gerarToken(membro)}`;
  tokens.tecnico = `Bearer ${gerarToken(tecnico)}`;
});

// Cria o reporte pela API, como na aplicação: começa com o voto do autor e por aprovar.
async function criarPorAprovar(extra = {}) {
  const res = await request(app)
    .post("/api/reportes")
    .set("Authorization", tokens.autor)
    .send({
      titulo: "Projetor sem HDMI",
      descricao: "O cabo HDMI da sala não funciona.",
      categoria: "Projetor",
      local: { bloco: "A", piso: 2, sala: "A.2.5" },
      ...extra,
    });
  assert.equal(res.status, 201);
  return res.body.reporte;
}

// Já aprovado por um técnico: é público e está Pendente.
async function criarReporte(extra) {
  const reporte = await criarPorAprovar(extra);
  await porEstado(reporte.id, "Pendente");
  return reporte;
}

const votar = (id, token) => request(app).post(`/api/reportes/${id}/votos`).set("Authorization", token);

const mudarEstado = (id, token, corpo) =>
  request(app).patch(`/api/reportes/${id}/estado`).set("Authorization", token).send(corpo);

async function porEstado(id, ...estados) {
  for (const estado of estados) {
    const res = await mudarEstado(id, tokens.tecnico, { estado, nota: "Passo do teste" });
    assert.equal(res.status, 200, `${estado}: ${res.body.erro}`);
  }
}

describe("POST /api/reportes/:id/votos", () => {
  it("o reporte começa com o voto do autor", async () => {
    const reporte = await criarReporte();
    assert.equal(reporte.totalVotos, 1);

    const guardado = await Reporte.findById(reporte.id);
    assert.deepEqual(guardado.votos.map(String), [autor.id]);
  });

  it("exige sessão iniciada", async () => {
    const reporte = await criarReporte();
    const res = await request(app).post(`/api/reportes/${reporte.id}/votos`);
    assert.equal(res.status, 401);
  });

  it("vota e, ao votar outra vez, retira o voto", async () => {
    const reporte = await criarReporte();

    const voto = await votar(reporte.id, tokens.membro);
    assert.equal(voto.status, 200);
    assert.deepEqual(voto.body, { totalVotos: 2, jaVotei: true });

    const retirado = await votar(reporte.id, tokens.membro);
    assert.equal(retirado.status, 200);
    assert.deepEqual(retirado.body, { totalVotos: 1, jaVotei: false });

    const guardado = await Reporte.findById(reporte.id);
    assert.deepEqual(guardado.votos.map(String), [autor.id]);
    assert.equal(guardado.totalVotos, 1);
  });

  it("não é possível votar duas vezes: a lista e o contador ficam sempre certos", async () => {
    const reporte = await criarReporte();
    const outros = await Promise.all(
      [1, 2, 3].map((i) => User.create({ nome: `Membro ${i}`, email: `m${i}@exemplo.pt`, password: "segura123" }))
    );

    // Vários utilizadores a votar ao mesmo tempo.
    const respostas = await Promise.all(outros.map((u) => votar(reporte.id, `Bearer ${gerarToken(u)}`)));
    assert.ok(respostas.every((r) => r.status === 200 && r.body.jaVotei));

    const guardado = await Reporte.findById(reporte.id);
    assert.equal(guardado.votos.length, 4);
    assert.equal(new Set(guardado.votos.map(String)).size, 4);
    assert.equal(guardado.totalVotos, 4);
  });

  it("o autor não pode votar nem retirar o próprio voto", async () => {
    const reporte = await criarReporte();
    const res = await votar(reporte.id, tokens.autor);
    assert.equal(res.status, 403);
    assert.match(res.body.erro, /autor/);
    assert.equal((await Reporte.findById(reporte.id)).totalVotos, 1);
  });

  it("não aceita votos num reporte resolvido, e volta a aceitar se for reaberto", async () => {
    const reporte = await criarReporte();
    await votar(reporte.id, tokens.membro);
    await porEstado(reporte.id, "Em Curso", "Resolvido");

    const fechado = await votar(reporte.id, tokens.membro);
    assert.equal(fechado.status, 409);
    assert.equal((await Reporte.findById(reporte.id)).totalVotos, 2);

    await porEstado(reporte.id, "Em Curso");
    const reaberto = await votar(reporte.id, tokens.membro);
    assert.equal(reaberto.status, 200);
    assert.deepEqual(reaberto.body, { totalVotos: 1, jaVotei: false });
  });

  it("devolve 404 para um reporte que não existe e 400 para um id inválido", async () => {
    const inexistente = await votar(new mongoose.Types.ObjectId(), tokens.membro);
    assert.equal(inexistente.status, 404);

    const invalido = await votar("nao-e-um-id", tokens.membro);
    assert.equal(invalido.status, 400);
  });
});

describe("estatísticas em GET /api/auth/me", () => {
  const estatisticas = async (token) =>
    (await request(app).get("/api/auth/me").set("Authorization", token)).body.estatisticas;

  it("conta os reportes criados e os votos nos dos outros, sem o voto automático do autor", async () => {
    const reporte = await criarReporte();
    await criarReporte({ titulo: "Outra avaria" });
    await votar(reporte.id, tokens.membro);

    assert.deepEqual(await estatisticas(tokens.autor), { reportadas: 2, votadas: 0 });
    assert.deepEqual(await estatisticas(tokens.membro), { reportadas: 0, votadas: 1 });

    await votar(reporte.id, tokens.membro);
    assert.deepEqual(await estatisticas(tokens.membro), { reportadas: 0, votadas: 0 });
  });
});

describe("meu nas respostas", () => {
  it("só diz a quem criou o reporte que é seu, na lista, nos semelhantes e no detalhe", async () => {
    const reporte = await criarReporte();
    const caminhos = ["", "/semelhantes?bloco=A&piso=2&categoria=Projetor", `/${reporte.id}`];
    for (const [token, esperado] of [
      [undefined, undefined],
      [tokens.membro, false],
      [tokens.tecnico, false],
      [tokens.autor, true],
    ]) {
      for (const caminho of caminhos) {
        const pedido = request(app).get(`/api/reportes${caminho}`);
        const { body } = await (token ? pedido.set("Authorization", token) : pedido);
        const recebido = body.reporte ?? body.reportes[0];
        assert.equal(recebido.meu, esperado, caminho);
        assert.equal(recebido.autor, undefined);
      }
    }
  });
});

describe("jaVotei nas respostas", () => {
  it("só aparece com sessão iniciada, na lista e no detalhe", async () => {
    const reporte = await criarReporte();
    await criarReporte({ titulo: "Outro reporte" });
    await votar(reporte.id, tokens.membro);

    const anonimo = await request(app).get("/api/reportes");
    assert.ok(anonimo.body.reportes.every((r) => r.jaVotei === undefined));

    const lista = await request(app).get("/api/reportes").set("Authorization", tokens.membro);
    const porTitulo = Object.fromEntries(lista.body.reportes.map((r) => [r.titulo, r.jaVotei]));
    assert.deepEqual(porTitulo, { "Projetor sem HDMI": true, "Outro reporte": false });
    assert.ok(lista.body.reportes.every((r) => r.votos === undefined && r.autor === undefined));

    const detalhe = await request(app).get(`/api/reportes/${reporte.id}`).set("Authorization", tokens.membro);
    assert.equal(detalhe.body.reporte.jaVotei, true);
    assert.equal(detalhe.body.reporte.autor, undefined);

    const detalheAnonimo = await request(app).get(`/api/reportes/${reporte.id}`);
    assert.equal(detalheAnonimo.body.reporte.jaVotei, undefined);
  });

  it("um token inválido nas rotas públicas é tratado como anónimo", async () => {
    await criarReporte();
    const res = await request(app).get("/api/reportes").set("Authorization", "Bearer token-estragado");
    assert.equal(res.status, 200);
    assert.equal(res.body.reportes[0].jaVotei, undefined);
  });
});

describe("PATCH /api/reportes/:id/estado", () => {
  it("exige sessão e perfil de técnico: um membro não muda o estado", async () => {
    const reporte = await criarReporte();

    const semSessao = await request(app).patch(`/api/reportes/${reporte.id}/estado`).send({ estado: "Em Curso" });
    assert.equal(semSessao.status, 401);

    for (const token of [tokens.membro, tokens.autor]) {
      const res = await mudarEstado(reporte.id, token, { estado: "Em Curso" });
      assert.equal(res.status, 403);
    }
    assert.equal((await Reporte.findById(reporte.id)).estado, "Pendente");
  });

  it("avança Pendente → Em Curso → Resolvido e regista cada passo no histórico", async () => {
    const reporte = await criarReporte();

    const analise = await mudarEstado(reporte.id, tokens.tecnico, { estado: "Em Curso", nota: "  A verificar  " });
    assert.equal(analise.status, 200);
    assert.equal(analise.body.reporte.estado, "Em Curso");

    const resolvido = await mudarEstado(reporte.id, tokens.tecnico, { estado: "Resolvido" });
    assert.equal(resolvido.status, 200);

    const { historico } = resolvido.body.reporte;
    assert.deepEqual(
      historico.map((h) => h.estado),
      ["Em Revisão", "Pendente", "Em Curso", "Resolvido"]
    );
    // O autor continua anónimo; os técnicos aparecem pelo nome.
    assert.equal(historico[0].por, undefined);
    assert.equal(historico[2].por, "João Técnico");
    assert.equal(historico[2].nota, "A verificar");
    assert.equal(historico[3].nota, undefined);
    assert.ok(historico.every((h) => h.data));
    assert.equal(resolvido.body.reporte.autor, undefined);
  });

  it("só os técnicos veem no histórico quem mudou o estado", async () => {
    const reporte = await criarReporte();
    const porDe = async (token) => {
      const pedido = request(app).get(`/api/reportes/${reporte.id}`);
      const res = await (token ? pedido.set("Authorization", token) : pedido);
      assert.equal(res.status, 200);
      return res.body.reporte.historico.map((h) => h.por);
    };
    for (const token of [undefined, tokens.membro, tokens.autor]) {
      assert.deepEqual(await porDe(token), [undefined, undefined]);
    }
    assert.deepEqual(await porDe(tokens.tecnico), [undefined, "João Técnico"]);
  });

  it("reabre um reporte resolvido, mas só com o motivo na nota", async () => {
    const reporte = await criarReporte();
    await porEstado(reporte.id, "Em Curso", "Resolvido");

    for (const corpo of [{ estado: "Em Curso" }, { estado: "Em Curso", nota: "   " }]) {
      const semMotivo = await mudarEstado(reporte.id, tokens.tecnico, corpo);
      assert.equal(semMotivo.status, 400);
      assert.match(semMotivo.body.erro, /motivo/);
    }

    const reaberto = await mudarEstado(reporte.id, tokens.tecnico, { estado: "Em Curso", nota: "A avaria voltou" });
    assert.equal(reaberto.status, 200);
    assert.equal(reaberto.body.reporte.estado, "Em Curso");
    assert.equal(reaberto.body.reporte.historico.at(-1).nota, "A avaria voltou");
  });

  it("volta de Em Curso a Pendente e de Rejeitado a Em Revisão, mas só com o motivo na nota", async () => {
    for (const [de, para] of [
      ["Em Curso", "Pendente"],
      ["Rejeitado", "Em Revisão"],
    ]) {
      const reporte = await criarReporte();
      await porEstado(reporte.id, de);

      for (const corpo of [{ estado: para }, { estado: para, nota: "   " }]) {
        const semMotivo = await mudarEstado(reporte.id, tokens.tecnico, corpo);
        assert.equal(semMotivo.status, 400);
        assert.match(semMotivo.body.erro, /motivo/);
      }

      const voltou = await mudarEstado(reporte.id, tokens.tecnico, { estado: para, nota: "Foi engano" });
      assert.equal(voltou.status, 200);
      assert.equal(voltou.body.reporte.estado, para);
      assert.equal(voltou.body.reporte.historico.at(-1).nota, "Foi engano");
    }
  });

  it("um reporte rejeitado só pode voltar à revisão", async () => {
    const reporte = await criarReporte();
    await porEstado(reporte.id, "Rejeitado");
    for (const estado of ["Pendente", "Em Curso", "Resolvido"]) {
      assert.equal((await mudarEstado(reporte.id, tokens.tecnico, { estado, nota: "x" })).status, 400);
    }
  });

  it("recusa saltar passos e repetir o estado atual", async () => {
    const reporte = await criarReporte();

    const casos = [
      [{ estado: "Resolvido" }, /Pendente para Resolvido/],
      [{ estado: "Pendente" }, /já está Pendente/],
    ];
    for (const [corpo, esperado] of casos) {
      const res = await mudarEstado(reporte.id, tokens.tecnico, corpo);
      assert.equal(res.status, 400, JSON.stringify(corpo));
      assert.match(res.body.erro, esperado);
    }

    await porEstado(reporte.id, "Em Curso", "Resolvido");
    const voltarDeResolvido = await mudarEstado(reporte.id, tokens.tecnico, { estado: "Pendente", nota: "x" });
    assert.equal(voltarDeResolvido.status, 400);

    const guardado = await Reporte.findById(reporte.id);
    assert.equal(guardado.estado, "Resolvido");
    assert.equal(guardado.historico.length, 4);
  });

  it("valida o estado e a nota", async () => {
    const reporte = await criarReporte();
    const casos = [
      [{}, /estado/],
      [{ estado: "Fechado" }, /estado/],
      [{ estado: ["Em Curso"] }, /estado/],
      [{ estado: "Em Curso", nota: 5 }, /nota/],
      [{ estado: "Em Curso", nota: "x".repeat(301) }, /300/],
    ];
    for (const [corpo, esperado] of casos) {
      const res = await mudarEstado(reporte.id, tokens.tecnico, corpo);
      assert.equal(res.status, 400, JSON.stringify(corpo));
      assert.match(res.body.erro, esperado);
    }
  });

  it("dois técnicos ao mesmo tempo: só uma mudança fica registada", async () => {
    const reporte = await criarReporte();
    const respostas = await Promise.all([
      mudarEstado(reporte.id, tokens.tecnico, { estado: "Em Curso" }),
      mudarEstado(reporte.id, tokens.tecnico, { estado: "Em Curso" }),
    ]);

    // Um passa; o outro é recusado (409 se chegou a meio, 400 se já viu o estado novo).
    const estados = respostas.map((r) => r.status).sort();
    assert.equal(estados[0], 200);
    assert.ok([400, 409].includes(estados[1]), String(estados[1]));
    const guardado = await Reporte.findById(reporte.id);
    assert.equal(guardado.historico.length, 3);
  });

  it("devolve 404 para um reporte que não existe", async () => {
    const res = await mudarEstado(new mongoose.Types.ObjectId(), tokens.tecnico, { estado: "Em Curso" });
    assert.equal(res.status, 404);
  });
});

describe("aprovação pelos técnicos", () => {
  const ver = (caminho, token) => {
    const pedido = request(app).get(`/api/reportes${caminho}`);
    return token ? pedido.set("Authorization", token) : pedido;
  };
  const POR_APROVAR = `?estado=${encodeURIComponent("Em Revisão")}`;

  it("por aprovar só o veem o autor e os técnicos; depois de aprovado é público", async () => {
    const reporte = await criarPorAprovar();
    assert.equal(reporte.estado, "Em Revisão");
    const semelhantes = "/semelhantes?bloco=A&piso=2&categoria=Projetor";

    for (const token of [undefined, tokens.membro]) {
      assert.equal((await ver(`/${reporte.id}`, token)).status, 404);
      assert.equal((await ver(POR_APROVAR, token)).status, 403);
    }
    for (const token of [undefined, tokens.membro, tokens.autor, tokens.tecnico]) {
      assert.equal((await ver("", token)).body.total, 0);
      assert.equal((await ver(semelhantes, token)).body.total, 0);
    }
    assert.equal((await ver("/meus", tokens.autor)).body.reportes[0].estado, "Em Revisão");
    assert.equal((await ver(`/${reporte.id}`, tokens.autor)).status, 200);
    assert.equal((await ver(`/${reporte.id}`, tokens.tecnico)).status, 200);
    assert.equal((await ver(POR_APROVAR, tokens.tecnico)).body.total, 1);

    await porEstado(reporte.id, "Pendente");
    assert.equal((await ver("")).body.reportes[0].estado, "Pendente");
    assert.equal((await ver(`/${reporte.id}`)).status, 200);
    assert.equal((await ver(POR_APROVAR, tokens.tecnico)).body.total, 0);
  });

  it("por aprovar não aceita votos nem guardados de outros, e não salta a aprovação", async () => {
    const reporte = await criarPorAprovar();
    assert.equal((await votar(reporte.id, tokens.membro)).status, 404);
    assert.equal((await votar(reporte.id, tokens.tecnico)).status, 404);
    const guardar = await request(app).put(`/api/reportes/${reporte.id}/guardar`).set("Authorization", tokens.membro);
    assert.equal(guardar.status, 404);
    for (const estado of ["Em Curso", "Resolvido"]) {
      assert.equal((await mudarEstado(reporte.id, tokens.tecnico, { estado })).status, 400);
    }
    assert.equal((await mudarEstado(reporte.id, tokens.autor, { estado: "Pendente" })).status, 403);
  });

  it("um técnico não cria reportes", async () => {
    const res = await request(app).post("/api/reportes").set("Authorization", tokens.tecnico).send({});
    assert.equal(res.status, 403);
    assert.equal(await Reporte.countDocuments(), 0);
  });

  it("um técnico não guarda reportes", async () => {
    const reporte = await criarReporte();
    const res = await request(app).put(`/api/reportes/${reporte.id}/guardar`).set("Authorization", tokens.tecnico);
    assert.equal(res.status, 403);
    assert.equal((await User.findById(tecnico.id)).guardados.length, 0);
  });
});

describe("GET /api/reportes/semelhantes", () => {
  const procurar = (query, token) => {
    const pedido = request(app).get("/api/reportes/semelhantes").query(query);
    return token ? pedido.set("Authorization", token) : pedido;
  };

  it("encontra reportes abertos no mesmo local e categoria", async () => {
    await criarReporte({ titulo: "Mesma sala" });
    await criarReporte({ titulo: "Outra sala", local: { bloco: "A", piso: 2, sala: "A.2.9" } });
    await criarReporte({ titulo: "Outra categoria", categoria: "Wi-Fi" });
    await criarReporte({ titulo: "Outro piso", local: { bloco: "A", piso: 1, sala: "A.2.5" } });
    const resolvido = await criarReporte({ titulo: "Já resolvido" });
    await porEstado(resolvido.id, "Em Curso", "Resolvido");

    const comSala = await procurar({ bloco: "A", piso: "2", categoria: "Projetor", sala: "a.2.5" });
    assert.equal(comSala.status, 200);
    assert.deepEqual(
      comSala.body.reportes.map((r) => r.titulo),
      ["Mesma sala"]
    );
    assert.equal(comSala.body.total, 1);
    assert.equal(comSala.body.reportes[0].autor, undefined);
    assert.equal(comSala.body.reportes[0].votos, undefined);

    const semSala = await procurar({ bloco: "A", piso: "2", categoria: "Projetor" });
    assert.deepEqual(semSala.body.reportes.map((r) => r.titulo).sort(), ["Mesma sala", "Outra sala"]);
  });

  it("diz se o utilizador já votou, para sugerir votar", async () => {
    const reporte = await criarReporte();
    await votar(reporte.id, tokens.membro);

    const res = await procurar({ bloco: "A", piso: "2", categoria: "Projetor", sala: "A.2.5" }, tokens.membro);
    assert.equal(res.body.reportes[0].jaVotei, true);
  });

  it("a sala é comparada como texto, sem operadores nem expressões regulares", async () => {
    await criarReporte();
    const res = await procurar({ bloco: "A", piso: "2", categoria: "Projetor", sala: "A.2.." });
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 0);
  });

  it("exige bloco, piso e categoria válidos", async () => {
    const invalidos = [
      { piso: "2", categoria: "Projetor" },
      { bloco: "A", categoria: "Projetor" },
      { bloco: "A", piso: "2" },
      { bloco: "Z", piso: "2", categoria: "Projetor" },
      { bloco: "A", piso: "9", categoria: "Projetor" },
      { bloco: "A", piso: "2", categoria: "Elevador" },
    ];
    for (const query of invalidos) {
      const res = await procurar(query);
      assert.equal(res.status, 400, JSON.stringify(query));
    }
  });
});
