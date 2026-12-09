const User = require("../models/User");
const ErroApi = require("../utils/ErroApi");
const { gerarToken } = require("../utils/token");

function lerTexto(valor) {
  return typeof valor === "string" ? valor.trim() : undefined;
}

async function registo(req, res) {
  const { nome, email, password } = req.body || {};

  const utilizador = await User.create({
    nome: lerTexto(nome),
    email: lerTexto(email),
    password: typeof password === "string" ? password : undefined,
  });

  res.status(201).json({ token: gerarToken(utilizador), utilizador });
}

async function login(req, res) {
  const email = lerTexto(req.body?.email);
  const password = req.body?.password;

  if (!email || typeof password !== "string" || !password) {
    throw new ErroApi(400, "Indique o email e a palavra-passe");
  }

  const utilizador = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!utilizador || !(await utilizador.compararPassword(password))) {
    throw new ErroApi(401, "Email ou palavra-passe incorretos");
  }

  res.json({ token: gerarToken(utilizador), utilizador });
}

async function obterPerfil(req, res) {
  res.json({ utilizador: req.utilizador });
}

async function atualizarPerfil(req, res) {
  const { nome, password, passwordAtual } = req.body || {};

  if (nome === undefined && password === undefined) {
    throw new ErroApi(400, "Não há nada para atualizar");
  }

  const utilizador = await User.findById(req.utilizador.id).select("+password");

  if (nome !== undefined) {
    utilizador.nome = lerTexto(nome);
  }

  if (password !== undefined) {
    if (typeof passwordAtual !== "string" || !(await utilizador.compararPassword(passwordAtual))) {
      throw new ErroApi(400, "A palavra-passe atual está incorreta");
    }
    utilizador.password = typeof password === "string" ? password : undefined;
  }

  await utilizador.save();
  res.json({ utilizador });
}

module.exports = { registo, login, obterPerfil, atualizarPerfil };
