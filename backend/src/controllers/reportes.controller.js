const Reporte = require("../models/Reporte");
const ErroApi = require("../utils/ErroApi");
const cloudinary = require("../config/cloudinary");

const LIMITE_POR_OMISSAO = 20;
const LIMITE_MAXIMO = 100;

// Os parâmetros da query podem vir como lista (?bloco=A&bloco=B); só aceitamos um valor de texto.
function filtroDeLista(query, nome, valores) {
  const valor = query[nome];
  if (valor === undefined) return undefined;
  if (typeof valor !== "string" || !valores.includes(valor)) {
    throw new ErroApi(400, `${nome} inválido. Valores possíveis: ${valores.join(", ")}`);
  }
  return valor;
}

function inteiro(valor, nome, minimo, maximo) {
  const numero = typeof valor === "string" && valor.trim() !== "" ? Number(valor) : NaN;
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
    throw new ErroApi(400, `${nome} tem de ser um número inteiro entre ${minimo} e ${maximo}`);
  }
  return numero;
}

function textoOpcional(valor, nome) {
  if (valor !== undefined && typeof valor !== "string") {
    throw new ErroApi(400, `${nome} tem de ser texto`);
  }
  return valor;
}

// A lista pública e "os meus" são iguais; só muda o filtro extra.
async function listarReportes(req, res, filtroExtra = {}) {
  const filtro = { ...filtroExtra };

  const bloco = filtroDeLista(req.query, "bloco", Reporte.BLOCOS);
  if (bloco) filtro["local.bloco"] = bloco;

  if (req.query.piso !== undefined) {
    filtro["local.piso"] = inteiro(req.query.piso, "piso", Reporte.PISO_MIN, Reporte.PISO_MAX);
  }

  const estado = filtroDeLista(req.query, "estado", Reporte.ESTADOS);
  if (estado) filtro.estado = estado;

  const categoria = filtroDeLista(req.query, "categoria", Reporte.CATEGORIAS);
  if (categoria) filtro.categoria = categoria;

  const pagina = req.query.pagina === undefined ? 1 : inteiro(req.query.pagina, "pagina", 1, Number.MAX_SAFE_INTEGER);
  const limite =
    req.query.limite === undefined ? LIMITE_POR_OMISSAO : inteiro(req.query.limite, "limite", 1, LIMITE_MAXIMO);

  const [total, reportes] = await Promise.all([
    Reporte.countDocuments(filtro),
    Reporte.find(filtro)
      // O reporte é anónimo: o autor nunca sai na API pública.
      .select("-historico -votos -autor")
      .sort({ totalVotos: -1, createdAt: -1, _id: -1 })
      .skip((pagina - 1) * limite)
      .limit(limite),
  ]);

  res.json({ total, pagina, limite, reportes });
}

async function listar(req, res) {
  return listarReportes(req, res);
}

// Os reportes de quem tem sessão iniciada (ecrã "Os meus").
async function meus(req, res) {
  return listarReportes(req, res, { autor: req.utilizador.id });
}

async function obter(req, res) {
  const reporte = await Reporte.findById(req.params.id)
    // O reporte é anónimo: o autor nunca sai. No histórico só aparece o nome dos técnicos.
    .select("-autor")
    .populate("historico.por", "nome perfil");
  if (!reporte) {
    throw new ErroApi(404, "Reporte não encontrado");
  }

  const dados = reporte.toJSON();
  dados.historico = dados.historico.map((entrada) => ({
    ...entrada,
    por: entrada.por?.perfil === "tecnico" ? entrada.por.nome : undefined,
  }));

  res.json({ reporte: dados });
}

async function criar(req, res) {
  const corpo = req.body || {};
  const local = corpo.local && typeof corpo.local === "object" ? corpo.local : {};

  // Só se copiam os campos permitidos: estado, autor, votos e foto nunca vêm do corpo do pedido
  // (a foto só entra como ficheiro, no campo "foto" de um pedido multipart).
  const reporte = new Reporte({
    titulo: textoOpcional(corpo.titulo, "O título"),
    descricao: textoOpcional(corpo.descricao, "A descrição"),
    categoria: textoOpcional(corpo.categoria, "A categoria"),
    local: {
      bloco: textoOpcional(local.bloco, "O bloco"),
      piso: local.piso,
      sala: textoOpcional(local.sala, "A sala"),
    },
    autor: req.utilizador.id,
    historico: [{ estado: "Pendente", por: req.utilizador.id, nota: "Reporte criado" }],
  });

  // Valida antes de enviar a foto, para não deixar imagens sem reporte.
  await reporte.validate();

  let foto;
  if (req.file) {
    try {
      foto = await cloudinary.enviarFoto(req.file.buffer);
    } catch (erro) {
      if (erro instanceof ErroApi) throw erro;
      console.error("Falha ao enviar a foto:", erro.message);
      throw new ErroApi(502, "Não foi possível guardar a foto. Tente novamente");
    }
    reporte.foto = foto.url;
    reporte.fotoId = foto.publicId;
  }

  try {
    await reporte.save();
  } catch (erro) {
    if (foto) await cloudinary.apagarFoto(foto.publicId);
    throw erro;
  }

  await reporte.populate([
    { path: "autor", select: "nome" },
    { path: "historico.por", select: "nome" },
  ]);
  res.status(201).json({ reporte });
}

module.exports = { listar, meus, obter, criar };
