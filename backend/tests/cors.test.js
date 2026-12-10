const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

// Não precisa de base de dados: só olha para os cabeçalhos.
const app = require("../src/app");

const origem = "http://localhost:4200";

describe("CORS", () => {
  it("aceita pedidos vindos de outra origem", async () => {
    const res = await request(app).get("/api-docs.json").set("Origin", origem);
    assert.equal(res.status, 200);
    assert.equal(res.headers["access-control-allow-origin"], "*");
  });

  it("responde à pré-verificação de um POST com sessão", async () => {
    const res = await request(app)
      .options("/api/reportes")
      .set("Origin", origem)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "authorization,content-type");
    assert.equal(res.status, 204);
    assert.match(res.headers["access-control-allow-origin"], /\*/);
    assert.match(res.headers["access-control-allow-methods"], /POST/i);
    assert.match(res.headers["access-control-allow-headers"], /authorization/i);
  });
});
