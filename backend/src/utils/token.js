const jwt = require("jsonwebtoken");

function obterSegredo() {
  const segredo = process.env.JWT_SECRET;
  if (!segredo) {
    throw new Error("JWT_SECRET não está definido no ficheiro .env");
  }
  return segredo;
}

function gerarToken(utilizador) {
  return jwt.sign({ perfil: utilizador.perfil }, obterSegredo(), {
    subject: utilizador.id,
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

function verificarToken(token) {
  return jwt.verify(token, obterSegredo());
}

module.exports = { gerarToken, verificarToken };
