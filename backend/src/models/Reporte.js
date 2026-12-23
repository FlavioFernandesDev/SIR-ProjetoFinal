const mongoose = require("mongoose");

// "Em Revisão": à espera de aprovação (da IA ou de um técnico). "Rejeitado": um técnico viu que era falso.
const ESTADOS = ["Em Revisão", "Pendente", "Em Curso", "Resolvido", "Rejeitado"];
// Nestes estados só o autor e os técnicos veem o reporte.
const ESTADOS_PRIVADOS = ["Em Revisão", "Rejeitado"];
// O que pode estar mal num reporte: um motivo por campo e um para conteúdo impróprio.
const MOTIVOS_FLAG = ["BAD_TITLE", "BAD_DESCRIPTION", "BAD_PHOTO", "BAD_CATEGORY", "BAD_LOCATION", "INAPPROPRIATE"];
const FLAG_DESCRICAO_MAX = 200;

const historicoSchema = new mongoose.Schema(
  {
    estado: { type: String, enum: ESTADOS, required: true },
    // Não vem quando a mudança foi automática (aprovado pela IA).
    por: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    data: { type: Date, default: Date.now },
    nota: { type: String, trim: true, maxlength: 300 },
  },
  { _id: false }
);

const flagSchema = new mongoose.Schema(
  {
    motivo: { type: String, enum: MOTIVOS_FLAG, required: true },
    descricao: { type: String, trim: true, maxlength: FLAG_DESCRICAO_MAX },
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
    // Opcional.
    descricao: {
      type: String,
      trim: true,
      maxlength: [1000, "A descrição não pode ter mais de 1000 caracteres"],
    },
    // URL da foto no Cloudinary e o id público dela (para a poder apagar).
    foto: { type: String, trim: true, maxlength: [500, "O URL da foto é demasiado longo"] },
    fotoId: { type: String, trim: true, maxlength: 300 },
    // As categorias, os blocos e os pisos possíveis são geridos pelos técnicos (ver Campus.js) e confirmados ao criar.
    local: {
      bloco: { type: String, required: [true, "O bloco é obrigatório"] },
      piso: {
        type: Number,
        required: [true, "O piso é obrigatório"],
        validate: { validator: Number.isInteger, message: "O piso tem de ser um número inteiro" },
        cast: "O piso tem de ser um número",
      },
      sala: { type: String, trim: true, maxlength: [30, "A sala não pode ter mais de 30 caracteres"] },
    },
    categoria: { type: String, required: [true, "A categoria é obrigatória"] },
    estado: {
      type: String,
      enum: { values: ESTADOS, message: `O estado tem de ser um destes: ${ESTADOS.join(", ")}` },
      default: "Em Revisão",
    },
    autor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Quem votou (um voto por utilizador). A lógica de votar é da issue #5.
    votos: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // Contador guardado para ordenar por votos. Mantém-se sincronizado com `votos` ao guardar.
    totalVotos: { type: Number, default: 0, min: 0 },
    historico: [historicoSchema],
    // Suspeitas encontradas pela IA ao criar. Só os técnicos as veem.
    flags: [flagSchema],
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
        delete ret.flags; // o controlador junta-as só para os técnicos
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
module.exports.ESTADOS = ESTADOS;
module.exports.ESTADOS_PRIVADOS = ESTADOS_PRIVADOS;
module.exports.MOTIVOS_FLAG = MOTIVOS_FLAG;
module.exports.FLAG_DESCRICAO_MAX = FLAG_DESCRICAO_MAX;
