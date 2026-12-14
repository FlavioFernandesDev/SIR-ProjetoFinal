const mongoose = require("mongoose");

// Valores usados nos wireframes do pitch (docs/pitch/PROMPT_FIGMA.md).
const CATEGORIAS = ["Wi-Fi", "Projetor", "Tomada", "Casa de banho", "Ar condicionado", "Porta", "Outro"];
const ESTADOS = ["Pendente", "Em Análise", "Resolvido"];
const BLOCOS = ["A", "B", "C"];
const PISO_MIN = 0;
const PISO_MAX = 3;

const historicoSchema = new mongoose.Schema(
  {
    estado: { type: String, enum: ESTADOS, required: true },
    por: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    data: { type: Date, default: Date.now },
    nota: { type: String, trim: true, maxlength: 300 },
  },
  { _id: false }
);

const reporteSchema = new mongoose.Schema(
  {
    titulo: {
      type: String,
      required: [true, "O título é obrigatório"],
      trim: true,
      minlength: [3, "O título tem de ter pelo menos 3 caracteres"],
      maxlength: [100, "O título não pode ter mais de 100 caracteres"],
    },
    descricao: {
      type: String,
      required: [true, "A descrição é obrigatória"],
      trim: true,
      minlength: [5, "A descrição tem de ter pelo menos 5 caracteres"],
      maxlength: [1000, "A descrição não pode ter mais de 1000 caracteres"],
    },
    // URL da foto no Cloudinary e o id público dela (para a poder apagar).
    foto: { type: String, trim: true, maxlength: [500, "O URL da foto é demasiado longo"] },
    fotoId: { type: String, trim: true, maxlength: 300 },
    local: {
      bloco: {
        type: String,
        required: [true, "O bloco é obrigatório"],
        enum: { values: BLOCOS, message: `O bloco tem de ser um destes: ${BLOCOS.join(", ")}` },
      },
      piso: {
        type: Number,
        required: [true, "O piso é obrigatório"],
        min: [PISO_MIN, `O piso tem de estar entre ${PISO_MIN} e ${PISO_MAX}`],
        max: [PISO_MAX, `O piso tem de estar entre ${PISO_MIN} e ${PISO_MAX}`],
        validate: { validator: Number.isInteger, message: "O piso tem de ser um número inteiro" },
        cast: "O piso tem de ser um número",
      },
      sala: { type: String, trim: true, maxlength: [30, "A sala não pode ter mais de 30 caracteres"] },
    },
    categoria: {
      type: String,
      required: [true, "A categoria é obrigatória"],
      enum: { values: CATEGORIAS, message: `A categoria tem de ser uma destas: ${CATEGORIAS.join(", ")}` },
    },
    estado: {
      type: String,
      enum: { values: ESTADOS, message: `O estado tem de ser um destes: ${ESTADOS.join(", ")}` },
      default: "Pendente",
    },
    autor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Quem votou (um voto por utilizador). A lógica de votar é da issue #5.
    votos: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // Contador guardado para ordenar por votos. Mantém-se sincronizado com `votos` ao guardar.
    totalVotos: { type: Number, default: 0, min: 0 },
    historico: [historicoSchema],
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.votos; // a lista de quem votou não é pública
        delete ret.fotoId;
        return ret;
      },
    },
  }
);

reporteSchema.pre("validate", function () {
  this.totalVotos = this.votos.length;
});

reporteSchema.index({ totalVotos: -1, createdAt: -1 });
reporteSchema.index({ "local.bloco": 1, "local.piso": 1, estado: 1, categoria: 1 });

const Reporte = mongoose.model("Reporte", reporteSchema);

module.exports = Reporte;
module.exports.CATEGORIAS = CATEGORIAS;
module.exports.ESTADOS = ESTADOS;
module.exports.BLOCOS = BLOCOS;
module.exports.PISO_MIN = PISO_MIN;
module.exports.PISO_MAX = PISO_MAX;
