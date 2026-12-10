const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const PERFIS = ["membro", "tecnico"];

const userSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, "O nome é obrigatório"],
      trim: true,
      minlength: [2, "O nome tem de ter pelo menos 2 caracteres"],
      maxlength: [80, "O nome não pode ter mais de 80 caracteres"],
    },
    email: {
      type: String,
      required: [true, "O email é obrigatório"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "O email não é válido"],
    },
    password: {
      type: String,
      required: [true, "A palavra-passe é obrigatória"],
      minlength: [8, "A palavra-passe tem de ter pelo menos 8 caracteres"],
      select: false,
    },
    perfil: {
      type: String,
      enum: { values: PERFIS, message: "Perfil inválido" },
      default: "membro",
    },
    // URL da foto de perfil no Cloudinary e o id público dela (para a apagar quando é trocada).
    foto: { type: String, trim: true, maxlength: 500 },
    fotoId: { type: String, trim: true, maxlength: 300 },
    // Reportes que guardou para ver mais tarde. É privado: só sai como "guardado" nos reportes do próprio.
    guardados: [{ type: mongoose.Schema.Types.ObjectId, ref: "Reporte" }],
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        delete ret.fotoId;
        delete ret.guardados;
        return ret;
      },
    },
  }
);

// Para contar quantas pessoas guardaram cada reporte.
userSchema.index({ guardados: 1 });

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.compararPassword = function (password) {
  return bcrypt.compare(password, this.password);
};

const User = mongoose.model("User", userSchema);

module.exports = User;
module.exports.PERFIS = PERFIS;
