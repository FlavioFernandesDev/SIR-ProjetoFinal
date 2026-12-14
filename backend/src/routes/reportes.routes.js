const { Router } = require("express");
const reportes = require("../controllers/reportes.controller");
const { autenticar, autenticarOpcional, exigirPerfil } = require("../middleware/auth");
const { receberFoto } = require("../middleware/upload");

const router = Router();

// As rotas públicas usam autenticarOpcional: quem tem sessão recebe também "jaVotei".
router.get("/", autenticarOpcional, reportes.listar);
// "meus" e "semelhantes" ficam antes de /:id, senão eram tratados como um id.
router.get("/meus", autenticar, reportes.meus);
router.get("/semelhantes", autenticarOpcional, reportes.semelhantes);
router.get("/:id", autenticarOpcional, reportes.obter);
router.post("/", autenticar, receberFoto, reportes.criar);
router.post("/:id/votos", autenticar, reportes.votar);
router.patch("/:id/estado", autenticar, exigirPerfil("tecnico"), reportes.mudarEstado);

module.exports = router;
