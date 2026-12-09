const User = require("../models/User");
const ErroApi = require("../utils/ErroApi");
const { verificarToken } = require("../utils/token");

async function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || "").split(" ");
  if (tipo !== "Bearer" || !token) {
    throw new ErroApi(401, "Tem de iniciar sessão");
  }

  let payload;
  try {
    payload = verificarToken(token);
  } catch {
    throw new ErroApi(401, "Sessão inválida ou expirada");
  }

  const utilizador = await User.findById(payload.sub);
  if (!utilizador) {
    throw new ErroApi(401, "Sessão inválida ou expirada");
  }

  req.utilizador = utilizador;
  next();
}

function exigirPerfil(...perfis) {
  return (req, res, next) => {
    if (!req.utilizador || !perfis.includes(req.utilizador.perfil)) {
      throw new ErroApi(403, "Não tem permissão para esta operação");
    }
    next();
  };
}

module.exports = { autenticar, exigirPerfil };
