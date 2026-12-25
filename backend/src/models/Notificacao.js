const mongoose = require("mongoose");
const Reporte = require("./Reporte");

// Aviso a um utilizador de que uma avaria sua, ou que guardou, mudou de estado.
const notificacaoSchema = new mongoose.Schema(
  {
    utilizador: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reporte: { type: mongoose.Schema.Types.ObjectId, ref: "Reporte", required: true },
    titulo: { type: String, required: true },
    // O estado para que passou. O texto é escrito no frontend, no idioma de cada um.
    estado: { type: String, enum: Reporte.ESTADOS, required: true },
    lida: { type: Boolean, default: false },
    data: { type: Date, default: Date.now },
  },
  {
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.utilizador;
        return ret;
      },
    },
  }
);

notificacaoSchema.index({ utilizador: 1, data: -1 });

module.exports = mongoose.model("Notificacao", notificacaoSchema);
