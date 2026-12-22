const Reporte = require("../models/Reporte");
const User = require("../models/User");
const ErroApi = require("../utils/ErroApi");
const cloudinary = require("../config/cloudinary");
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
  const id = req.utilizador._id;
  const [reportadas, votadas] = await Promise.all([
    Reporte.countDocuments({ autor: id }),
    // Cada reporte começa com o voto do autor: os próprios não contam como votados.
    Reporte.countDocuments({ votos: id, autor: { $ne: id } }),
  ]);
  res.json({ utilizador: req.utilizador, estatisticas: { reportadas, votadas } });
}

// Nome, palavra-passe e foto (ficheiro, em multipart). Ou fica tudo guardado ou não fica nada.
async function atualizarPerfil(req, res) {
  const { nome, password, passwordAtual } = req.body || {};

  if (nome === undefined && password === undefined && !req.file) {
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

  if (!req.file) {
    await utilizador.save();
    return res.json({ utilizador });
  }

  // Valida antes de enviar a foto, para não deixar imagens sem dono.
  await utilizador.validate();

  let foto;
  try {
    foto = await cloudinary.enviarFoto(req.file.buffer, cloudinary.PASTA_PERFIS);
  } catch (erro) {
    if (erro instanceof ErroApi) throw erro;
    console.error("Falha ao enviar a foto de perfil:", erro.message);
    throw new ErroApi(502, "Não foi possível guardar a foto. Tente novamente");
  }

  const fotoAnterior = utilizador.fotoId;
  utilizador.foto = foto.url;
  utilizador.fotoId = foto.publicId;
  try {
    await utilizador.save();
  } catch (erro) {
    await cloudinary.apagarFoto(foto.publicId);
    throw erro;
  }
  if (fotoAnterior) await cloudinary.apagarFoto(fotoAnterior);

  res.json({ utilizador });
}

module.exports = { registo, login, obterPerfil, atualizarPerfil };
