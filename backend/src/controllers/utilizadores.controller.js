const User = require("../models/User");
const ErroApi = require("../utils/ErroApi");

async function listar(req, res) {
  const filtro = {};
  if (req.query.perfil) {
    if (!User.PERFIS.includes(req.query.perfil)) {
      throw new ErroApi(400, "Perfil inválido");
    }
    filtro.perfil = req.query.perfil;
  }

  const utilizadores = await User.find(filtro).sort({ nome: 1 });
  res.json({ total: utilizadores.length, utilizadores });
}

async function alterarPerfil(req, res) {
  const { perfil } = req.body || {};

  if (!User.PERFIS.includes(perfil)) {
    throw new ErroApi(400, `O perfil tem de ser um destes: ${User.PERFIS.join(", ")}`);
  }
  if (req.params.id === req.utilizador.id) {
    throw new ErroApi(400, "Não pode alterar o seu próprio perfil");
  }

  const utilizador = await User.findById(req.params.id);
  if (!utilizador) {
    throw new ErroApi(404, "Utilizador não encontrado");
  }

  utilizador.perfil = perfil;
  await utilizador.save();
  res.json({ utilizador });
}

module.exports = { listar, alterarPerfil };
