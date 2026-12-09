const mongoose = require("mongoose");

function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: "Rota não encontrada" });
}

// eslint-disable-next-line no-unused-vars
function tratarErros(err, req, res, next) {
  if (err instanceof mongoose.Error.ValidationError) {
    const mensagens = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ erro: mensagens.join(". ") });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ erro: "Identificador inválido" });
  }
  if (err.code === 11000) {
    return res.status(409).json({ erro: "Já existe uma conta com este email" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ erro: "O corpo do pedido não é JSON válido" });
  }

  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ erro: status === 500 ? "Erro interno do servidor" : err.message });
}

module.exports = { rotaNaoEncontrada, tratarErros };
