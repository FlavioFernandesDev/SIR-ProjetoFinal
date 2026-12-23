const mongoose = require("mongoose");
const Reporte = require("./Reporte");

const ID = "campus";
const NOME_MAX = 30;
const PISO_MIN = -5;
const PISO_MAX = 50;
// Valores com que o campus começa; depois são os técnicos que os mudam.
const CATEGORIAS = [
  { nome: "Wi-Fi", icone: "wifi" },
  { nome: "Projetor", icone: "projetor" },
  { nome: "Tomada", icone: "tomada" },
  { nome: "Casa de banho", icone: "wc" },
  { nome: "Ar condicionado", icone: "ar" },
  { nome: "Porta", icone: "porta" },
  { nome: "Outro" },
];
const BLOCOS = ["A", "B", "C"];
const PISOS = [0, 1, 2, 3]; // em cada bloco

const nome = {
  type: String,
  trim: true,
  required: [true, "O nome é obrigatório"],
  maxlength: [NOME_MAX, `O nome não pode ter mais de ${NOME_MAX} caracteres`],
};
const piso = {
  type: Number,
  required: [true, "O piso é obrigatório"],
  min: [PISO_MIN, `O piso tem de estar entre ${PISO_MIN} e ${PISO_MAX}`],
  max: [PISO_MAX, `O piso tem de estar entre ${PISO_MIN} e ${PISO_MAX}`],
  validate: { validator: Number.isInteger, message: "O piso tem de ser um número inteiro" },
  cast: "O piso tem de ser um número",
};

// Troca o _id por id, no campus e em cada opção.
const toJSON = {
  transform(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
};
const opcao = (campos) => [new mongoose.Schema(campos, { toJSON })];

// Um único documento com as opções do formulário "Reportar".
const campusSchema = new mongoose.Schema(
  {
    _id: { type: String, default: ID },
    // O ícone fica com a categoria quando ela muda de nome.
    categorias: opcao({ nome, icone: String }),
    blocos: opcao({ nome }),
    // Cada bloco tem os seus pisos.
    pisos: opcao({ numero: piso, bloco: { type: String, required: true } }),
    // Sugestões para o campo "Sala", que continua a aceitar qualquer texto.
    salas: opcao({ nome, bloco: { type: String, required: true }, piso }),
  },
  {
    // Dois técnicos a editar ao mesmo tempo: o segundo recebe um erro em vez de apagar o que o primeiro fez.
    optimisticConcurrency: true,
    toJSON,
  }
);

const Campus = mongoose.model("Campus", campusSchema, "campus");

const iguais = (a, b) => a.trim().localeCompare(b.trim(), "pt", { sensitivity: "accent" }) === 0;

// As salas já usadas em reportes publicados servem de primeiras sugestões.
async function salasDosReportes() {
  const usadas = await Reporte.aggregate([
    { $match: { estado: { $nin: Reporte.ESTADOS_PRIVADOS }, "local.sala": { $type: "string", $ne: "" } } },
    { $group: { _id: { bloco: "$local.bloco", piso: "$local.piso", nome: "$local.sala" } } },
    { $sort: { _id: 1 } },
  ]);
  const salas = [];
  for (const { _id: sala } of usadas) {
    const repetida = salas.some((s) => s.bloco === sala.bloco && s.piso === sala.piso && iguais(s.nome, sala.nome));
    if (!repetida) salas.push(sala);
  }
  return salas;
}

const pisosDosBlocos = (blocos, numeros) => blocos.flatMap((bloco) => numeros.map((numero) => ({ numero, bloco })));

// Antes os pisos eram comuns a todos os blocos: cada bloco fica com uma cópia deles.
async function separarPisos(campus) {
  if (campus.pisos.every((p) => p.bloco)) return campus;
  campus.pisos = pisosDosBlocos(campus.blocos.map((b) => b.nome), campus.pisos.map((p) => p.numero));
  try {
    return await campus.save();
  } catch (erro) {
    // Outro pedido separou-os entretanto.
    if (erro instanceof mongoose.Error.VersionError) return Campus.findById(ID);
    throw erro;
  }
}

// Na primeira vez cria o campus com os valores iniciais.
async function obterCampus() {
  const existente = await Campus.findById(ID);
  if (existente) return separarPisos(existente);
  try {
    return await Campus.create({
      categorias: CATEGORIAS,
      blocos: BLOCOS.map((b) => ({ nome: b })),
      pisos: pisosDosBlocos(BLOCOS, PISOS),
      salas: await salasDosReportes(),
    });
  } catch (erro) {
    // Outro pedido criou-o entretanto.
    if (erro.code === 11000) return Campus.findById(ID);
    throw erro;
  }
}

module.exports = Campus;
module.exports.obterCampus = obterCampus;
module.exports.iguais = iguais;
module.exports.NOME_MAX = NOME_MAX;
module.exports.PISO_MIN = PISO_MIN;
module.exports.PISO_MAX = PISO_MAX;
