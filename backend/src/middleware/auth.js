const User = require("../models/User");
const ErroApi = require("../utils/ErroApi");
const { verificarToken } = require("../utils/token");

// Devolve o utilizador do token, ou lança 401 se o token não for válido.
async function utilizadorDoToken(token) {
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
  return utilizador;
}

async function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || "").split(" ");
  if (tipo !== "Bearer" || !token) {
    throw new ErroApi(401, "Tem de iniciar sessão");
  }

  req.utilizador = await utilizadorDoToken(token);
  next();
}

// Para rotas públicas que mostram mais informação a quem tem sessão (ex.: "jaVotei").
// Sem token, ou com um token inválido ou expirado, o pedido continua como anónimo.
async function autenticarOpcional(req, res, next) {
  const [tipo, token] = (req.headers.authorization || "").split(" ");
  if (tipo === "Bearer" && token) {
    try {
      req.utilizador = await utilizadorDoToken(token);
    } catch (erro) {
      if (!(erro instanceof ErroApi)) throw erro;
    }
  }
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

module.exports = { utilizadorDoToken, autenticar, autenticarOpcional, exigirPerfil };
