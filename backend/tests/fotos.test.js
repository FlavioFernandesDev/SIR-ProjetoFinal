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

// PNG válido de 1x1 píxel.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64"
);
const FOTO_FALSA = { url: "https://res.cloudinary.com/teste/image/upload/v1/fixmycampus/reportes/abc.png", publicId: "fixmycampus/reportes/abc" };

let mongo;
let token;

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await mongoose.connect(uri, { dbName: "fixmycampus_teste_fotos" });
  await Promise.all([User.init(), Reporte.init()]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Reporte.deleteMany({})]);
  const autor = await User.create({ nome: "Ana Costa", email: "ana@exemplo.pt", password: "segura123" });
  token = gerarToken(autor);
});

afterEach(() => mock.restoreAll());

// Pedido multipart com os campos obrigatórios; `foto` é opcional.
function enviar({ foto, contentType = "image/png", filename = "foto.png", campos = {} } = {}) {
  const valores = {
    titulo: "Projetor sem HDMI",
    descricao: "O cabo HDMI da sala não funciona.",
    categoria: "Projetor",
    "local[bloco]": "A",
    "local[piso]": "2",
    "local[sala]": "A.2.5",
    ...campos,
  };
  let req = request(app).post("/api/reportes").set("Authorization", `Bearer ${token}`);
  for (const [nome, valor] of Object.entries(valores)) {
    if (valor !== undefined) req = req.field(nome, valor);
  }
  if (foto) req = req.attach("foto", foto, { filename, contentType });
  return req;
}

describe("POST /api/reportes com foto", () => {
  it("guarda a foto e o URL no reporte", async () => {
    const enviarFoto = mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);

    const res = await enviar({ foto: PNG });

    assert.equal(res.status, 201);
    assert.equal(res.body.reporte.foto, FOTO_FALSA.url);
    assert.equal(res.body.reporte.fotoId, undefined, "o id interno não sai na API");
    assert.deepEqual(res.body.reporte.local, { bloco: "A", piso: 2, sala: "A.2.5" });
    assert.equal(enviarFoto.mock.callCount(), 1);
    assert.ok(Buffer.isBuffer(enviarFoto.mock.calls[0].arguments[0]));
    assert.equal(enviarFoto.mock.calls[0].arguments[0].length, PNG.length);

    const guardado = await Reporte.findById(res.body.reporte.id);
    assert.equal(guardado.foto, FOTO_FALSA.url);
    assert.equal(guardado.fotoId, FOTO_FALSA.publicId);
  });

  it("a foto aparece no detalhe e na lista", async () => {
    mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);
    const criado = await enviar({ foto: PNG });

    // Só é público depois de aprovado.
    await Reporte.updateOne({ _id: criado.body.reporte.id }, { estado: "Pendente" });

    const detalhe = await request(app).get(`/api/reportes/${criado.body.reporte.id}`);
    assert.equal(detalhe.body.reporte.foto, FOTO_FALSA.url);
    const lista = await request(app).get("/api/reportes");
    assert.equal(lista.body.reportes[0].foto, FOTO_FALSA.url);
  });

  it("aceita JPG e WebP", async () => {
    mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
    const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBPVP8 "), Buffer.alloc(16)]);

    assert.equal((await enviar({ foto: jpeg, contentType: "image/jpeg", filename: "a.jpg" })).status, 201);
    assert.equal((await enviar({ foto: webp, contentType: "image/webp", filename: "a.webp" })).status, 201);
  });

  it("continua a funcionar sem foto (JSON) e ignora um campo foto no corpo", async () => {
    const enviarFoto = mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);

    const res = await request(app)
      .post("/api/reportes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        titulo: "Sem foto",
        descricao: "Reporte sem imagem.",
        categoria: "Porta",
        local: { bloco: "B", piso: 0 },
        foto: "https://exemplo.pt/imagem-qualquer.png",
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.reporte.foto, undefined);
    assert.equal(enviarFoto.mock.callCount(), 0);
  });

  it("recusa ficheiros que não são JPG, PNG ou WebP", async () => {
    const enviarFoto = mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);

    const texto = await enviar({ foto: Buffer.from("olá"), contentType: "text/plain", filename: "a.txt" });
    assert.equal(texto.status, 400);
    assert.match(texto.body.erro, /JPG, PNG ou WebP/);

    const gif = await enviar({ foto: Buffer.from("GIF89a"), contentType: "image/gif", filename: "a.gif" });
    assert.equal(gif.status, 400);

    assert.equal(enviarFoto.mock.callCount(), 0);
    assert.equal(await Reporte.countDocuments(), 0);
  });

  it("recusa um ficheiro que diz ser imagem mas não é", async () => {
    const enviarFoto = mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);

    const res = await enviar({ foto: Buffer.from("<script>alert(1)</script>"), contentType: "image/png" });

    assert.equal(res.status, 400);
    assert.match(res.body.erro, /não é uma imagem/);
    assert.equal(enviarFoto.mock.callCount(), 0);
  });

  it("recusa fotos com mais de 5 MB", async () => {
    const enviarFoto = mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);
    const grande = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);

    const res = await enviar({ foto: grande });

    assert.equal(res.status, 413);
    assert.match(res.body.erro, /5 MB/);
    assert.equal(enviarFoto.mock.callCount(), 0);
  });

  it("recusa mais do que uma foto ou o campo errado", async () => {
    mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);

    const duas = await enviar({ foto: PNG }).attach("foto", PNG, { filename: "b.png", contentType: "image/png" });
    assert.equal(duas.status, 400);

    const campoErrado = await request(app)
      .post("/api/reportes")
      .set("Authorization", `Bearer ${token}`)
      .attach("imagem", PNG, { filename: "a.png", contentType: "image/png" });
    assert.equal(campoErrado.status, 400);
  });

  it("não envia a foto se os dados do reporte forem inválidos", async () => {
    const enviarFoto = mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);

    const res = await enviar({ foto: PNG, campos: { categoria: "Elevador" } });

    assert.equal(res.status, 400);
    assert.match(res.body.erro, /categoria/);
    assert.equal(enviarFoto.mock.callCount(), 0, "não pode deixar uma foto sem reporte");
  });

  it("exige sessão iniciada", async () => {
    const enviarFoto = mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);
    const res = await request(app)
      .post("/api/reportes")
      .field("titulo", "x")
      .attach("foto", PNG, { filename: "a.png", contentType: "image/png" });

    assert.equal(res.status, 401);
    assert.equal(enviarFoto.mock.callCount(), 0);
  });

  it("responde 502 e não guarda nada se o Cloudinary falhar", async () => {
    mock.method(console, "error", () => {});
    mock.method(cloudinary, "enviarFoto", async () => {
      throw new Error("Cloudinary em baixo");
    });

    const res = await enviar({ foto: PNG });

    assert.equal(res.status, 502);
    assert.match(res.body.erro, /guardar a foto/);
    assert.doesNotMatch(res.body.erro, /Cloudinary em baixo/, "não expõe detalhes internos");
    assert.equal(await Reporte.countDocuments(), 0);
  });

  it("apaga a foto do Cloudinary se o reporte não chegar a ser guardado", async () => {
    mock.method(console, "error", () => {});
    mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);
    const apagarFoto = mock.method(cloudinary, "apagarFoto", async () => {});
    mock.method(Reporte.prototype, "save", async () => {
      throw new Error("falha ao guardar");
    });

    const res = await enviar({ foto: PNG });

    assert.equal(res.status, 500);
    assert.equal(apagarFoto.mock.callCount(), 1);
    assert.equal(apagarFoto.mock.calls[0].arguments[0], FOTO_FALSA.publicId);
  });

  it("responde 503 se o Cloudinary não estiver configurado", async () => {
    for (const v of ["CLOUDINARY_URL", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"]) {
      delete process.env[v];
    }

    const res = await enviar({ foto: PNG });

    assert.equal(res.status, 503);
    assert.match(res.body.erro, /não está configurado/);
    assert.equal(await Reporte.countDocuments(), 0);
  });
});

describe("config do Cloudinary", () => {
  it("reconhece a configuração por CLOUDINARY_URL ou pelas três variáveis", () => {
    const guardadas = { ...process.env };
    for (const v of ["CLOUDINARY_URL", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"]) {
      delete process.env[v];
    }
    try {
      assert.equal(cloudinary.estaConfigurado(), false);

      process.env.CLOUDINARY_CLOUD_NAME = "n";
      process.env.CLOUDINARY_API_KEY = "k";
      assert.equal(cloudinary.estaConfigurado(), false, "faltava o segredo");
      process.env.CLOUDINARY_API_SECRET = "s";
      assert.equal(cloudinary.estaConfigurado(), true);

      delete process.env.CLOUDINARY_CLOUD_NAME;
      process.env.CLOUDINARY_URL = "cloudinary://k:s@n";
      assert.equal(cloudinary.estaConfigurado(), true);
    } finally {
      Object.assign(process.env, guardadas);
    }
  });
});

describe("PATCH /api/auth/me com foto de perfil", () => {
  const NOVA = { url: "https://res.cloudinary.com/teste/image/upload/v1/fixmycampus/perfis/b.png", publicId: "fixmycampus/perfis/b" };
  const mudar = () => request(app).patch("/api/auth/me").set("Authorization", `Bearer ${token}`);
  const comFoto = (req, atual = "segura123") => req.field("passwordAtual", atual).attach("foto", PNG, { filename: "eu.png", contentType: "image/png" });

  it("guarda o nome e a foto, na pasta dos perfis, e não mostra o id interno", async () => {
    const enviarFoto = mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);
    const res = await comFoto(mudar().field("nome", "Ana Nova"));
    assert.equal(res.status, 200);
    assert.equal(res.body.utilizador.nome, "Ana Nova");
    assert.equal(res.body.utilizador.foto, FOTO_FALSA.url);
    assert.equal(res.body.utilizador.fotoId, undefined);
    assert.equal(enviarFoto.mock.calls[0].arguments[1], "fixmycampus/perfis");
  });

  it("ao trocar de foto apaga a anterior", async () => {
    let foto = FOTO_FALSA;
    mock.method(cloudinary, "enviarFoto", async () => foto);
    const apagarFoto = mock.method(cloudinary, "apagarFoto", async () => {});
    await comFoto(mudar());
    assert.equal(apagarFoto.mock.callCount(), 0);

    foto = NOVA;
    const res = await comFoto(mudar());
    assert.equal(res.body.utilizador.foto, NOVA.url);
    assert.deepEqual(apagarFoto.mock.calls.map((c) => c.arguments[0]), [FOTO_FALSA.publicId]);
  });

  it("com a palavra-passe atual errada ou um nome inválido não envia a foto nem muda nada", async () => {
    const enviarFoto = mock.method(cloudinary, "enviarFoto", async () => FOTO_FALSA);
    const errada = await comFoto(
      mudar().field("nome", "Outro"),
      "errada123"
    );
    assert.equal(errada.status, 400);
    assert.equal((await comFoto(mudar().field("nome", "A"))).status, 400);

    assert.equal(enviarFoto.mock.callCount(), 0);
    const guardado = await User.findOne({ email: "ana@exemplo.pt" });
    assert.equal(guardado.nome, "Ana Costa");
    assert.equal(guardado.foto, undefined);
  });

  it("se o envio falhar o nome também não muda", async () => {
    mock.method(console, "error", () => {});
    mock.method(cloudinary, "enviarFoto", async () => {
      throw new Error("sem rede");
    });
    assert.equal((await comFoto(mudar().field("nome", "Ana Nova"))).status, 502);
    assert.equal((await User.findOne({ email: "ana@exemplo.pt" })).nome, "Ana Costa");
  });

  it("ignora um campo foto em JSON", async () => {
    const res = await mudar().send({ nome: "Ana Nova", passwordAtual: "segura123", foto: "https://exemplo.pt/x.png" });
    assert.equal(res.status, 200);
    assert.equal(res.body.utilizador.foto, undefined);
  });
});
