const { Router } = require("express");
const mongoose = require("mongoose");

const router = Router();

// Estado da API e da ligação ao MongoDB. Responde 503 se a base de dados não estiver ligada,
// para que a plataforma de deploy possa usar esta rota como verificação de saúde.
router.get("/", (req, res) => {
  const baseDadosLigada = mongoose.connection.readyState === 1;
  res.status(baseDadosLigada ? 200 : 503).json({
    estado: baseDadosLigada ? "ok" : "indisponivel",
    baseDados: baseDadosLigada ? "ligada" : "desligada",
    uptime: Math.round(process.uptime()),
  });
});

module.exports = router;
