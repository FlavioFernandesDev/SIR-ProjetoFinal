const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../src/app");

// Os testes de um ficheiro correm pela ordem em que estão escritos: primeiro ainda sem ligação à base de dados.
describe("GET /api/health sem base de dados", () => {
  it("responde 503 a dizer que a base de dados está desligada", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.status, 503);
    assert.equal(res.body.estado, "indisponivel");
    assert.equal(res.body.baseDados, "desligada");
  });
});

describe("GET /api/health com base de dados", () => {
  let mongo;

  before(async () => {
    let uri = process.env.TEST_MONGODB_URI;
    if (!uri) {
      mongo = await MongoMemoryServer.create();
      uri = mongo.getUri();
    }
    await mongoose.connect(uri, { dbName: "fixmycampus_teste_health" });
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    if (mongo) await mongo.stop();
  });

  it("responde 200 sem precisar de sessão", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.estado, "ok");
    assert.equal(res.body.baseDados, "ligada");
    assert.equal(typeof res.body.uptime, "number");
  });
});
