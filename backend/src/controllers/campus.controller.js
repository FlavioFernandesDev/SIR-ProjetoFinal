const mongoose = require("mongoose");
const { obterCampus, iguais } = require("../models/Campus");
const Reporte = require("../models/Reporte");
const ErroApi = require("../utils/ErroApi");

const TIPOS = ["categorias", "blocos", "pisos", "salas"];

function lerTipo(req) {
  if (!TIPOS.includes(req.params.tipo)) throw new ErroApi(404, "Rota não encontrada");
  return req.params.tipo;
}

function lerNome(corpo) {
  if (typeof corpo.nome !== "string" || !corpo.nome.trim()) throw new ErroApi(400, "O nome é obrigatório");
  return corpo.nome.trim();
}

function lerNumero(corpo) {
  if (!Number.isInteger(corpo.numero)) throw new ErroApi(400, "O piso tem de ser um número inteiro");
  return corpo.numero;
}

function lerItem(campus, tipo, id) {
  const item = mongoose.isValidObjectId(id) ? campus[tipo].id(id) : null;
  if (!item) throw new ErroApi(404, "Esta opção já não existe");
  return item;
}

function impedirRepetido(campus, tipo, novo, atual) {
  const repetido = campus[tipo].some((outro) => {
    if (outro === atual) return false;
    if (tipo === "pisos") return outro.numero === novo.numero;
    if (tipo === "salas" && (outro.bloco !== novo.bloco || outro.piso !== novo.piso)) return false;
    return iguais(outro.nome, novo.nome);
  });
  if (repetido) throw new ErroApi(409, "Esta opção já existe");
}

async function guardar(campus) {
  try {
    await campus.save();
  } catch (erro) {
    if (erro instanceof mongoose.Error.VersionError) {
      throw new ErroApi(409, "As opções mudaram entretanto. Atualize e tente novamente");
    }
    throw erro;
  }
}

async function obter(req, res) {
  res.json({ campus: await obterCampus() });
}

async function adicionar(req, res) {
  const tipo = lerTipo(req);
  const corpo = req.body || {};
  const campus = await obterCampus();

  const novo = tipo === "pisos" ? { numero: lerNumero(corpo) } : { nome: lerNome(corpo) };
  if (tipo === "salas") {
    if (!campus.blocos.some((b) => b.nome === corpo.bloco) || !campus.pisos.some((p) => p.numero === corpo.piso)) {
      throw new ErroApi(400, "O bloco ou o piso não existe");
    }
    novo.bloco = corpo.bloco;
    novo.piso = corpo.piso;
  }
  impedirRepetido(campus, tipo, novo);

  campus[tipo].push(novo);
  await guardar(campus);
  res.status(201).json({ campus });
}

// Os reportes que usavam o valor antigo passam a ter o novo, sem contar como alteração do reporte.
async function atualizarReportes(filtro, valores) {
  await Reporte.updateMany(filtro, { $set: valores }, {
    timestamps: false,
    // As salas são escritas à mão: "a.2.5" é a mesma que "A.2.5".
    collation: { locale: "pt", strength: 2 },
  });
}

async function alterar(req, res) {
  const tipo = lerTipo(req);
  const corpo = req.body || {};
  const campus = await obterCampus();
  const item = lerItem(campus, tipo, req.params.id);

  if (tipo === "pisos") {
    const antigo = item.numero;
    const numero = lerNumero(corpo);
    impedirRepetido(campus, tipo, { numero }, item);
    item.numero = numero;
    for (const sala of campus.salas) if (sala.piso === antigo) sala.piso = numero;
    await guardar(campus);
    await atualizarReportes({ "local.piso": antigo }, { "local.piso": numero });
  } else {
    const antigo = item.nome;
    const nome = lerNome(corpo);
    impedirRepetido(campus, tipo, { nome, bloco: item.bloco, piso: item.piso }, item);
    item.nome = nome;
    if (tipo === "blocos") {
      for (const sala of campus.salas) if (sala.bloco === antigo) sala.bloco = nome;
    }
    await guardar(campus);
    if (tipo === "categorias") {
      await atualizarReportes({ categoria: antigo }, { categoria: nome });
    } else if (tipo === "blocos") {
      await atualizarReportes({ "local.bloco": antigo }, { "local.bloco": nome });
    } else {
      await atualizarReportes(
        { "local.bloco": item.bloco, "local.piso": item.piso, "local.sala": antigo },
        { "local.sala": nome }
      );
    }
  }
  res.json({ campus });
}

// Os reportes antigos ficam como estão; a opção só deixa de se poder escolher.
async function remover(req, res) {
  const tipo = lerTipo(req);
  const campus = await obterCampus();
  const item = lerItem(campus, tipo, req.params.id);
  // Sem nenhuma categoria, bloco ou piso ninguém conseguia reportar.
  if (tipo !== "salas" && campus[tipo].length === 1) {
    throw new ErroApi(409, "Tem de ficar pelo menos uma opção");
  }

  if (tipo === "blocos") campus.salas = campus.salas.filter((s) => s.bloco !== item.nome);
  if (tipo === "pisos") campus.salas = campus.salas.filter((s) => s.piso !== item.numero);
  item.deleteOne();
  await guardar(campus);
  res.json({ campus });
}

module.exports = { obter, adicionar, alterar, remover };
