const Notificacao = require("../models/Notificacao");
const ErroApi = require("../utils/ErroApi");

const LIMITE = 50;

// As mais recentes de quem tem sessão iniciada.
async function listar(req, res) {
  const notificacoes = await Notificacao.find({ utilizador: req.utilizador._id })
    .sort({ data: -1, _id: -1 })
    .limit(LIMITE);
  res.json({ notificacoes });
}

async function marcarLida(req, res) {
  const notificacao = await Notificacao.findOneAndUpdate(
    { _id: req.params.id, utilizador: req.utilizador._id },
    { $set: { lida: true } },
    { returnDocument: "after" }
  );
  if (!notificacao) throw new ErroApi(404, "Notificação não encontrada");
  res.json({ notificacao });
}

async function marcarTodasLidas(req, res) {
  await Notificacao.updateMany({ utilizador: req.utilizador._id, lida: false }, { $set: { lida: true } });
  res.status(204).end();
}

module.exports = { listar, marcarLida, marcarTodasLidas };
