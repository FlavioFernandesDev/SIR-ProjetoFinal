const { Router } = require("express");
const reportes = require("../controllers/reportes.controller");
const { autenticar, autenticarOpcional, exigirPerfil } = require("../middleware/auth");
const { receberFoto } = require("../middleware/upload");

const router = Router();

// As rotas públicas usam autenticarOpcional: quem tem sessão recebe também "jaVotei" e "guardado".
router.get("/", autenticarOpcional, reportes.listar);
// "meus", "guardados" e "semelhantes" ficam antes de /:id, senão eram tratados como um id.
router.get("/meus", autenticar, reportes.meus);
router.get("/guardados", autenticar, reportes.guardados);
router.get("/semelhantes", autenticarOpcional, reportes.semelhantes);
router.get("/:id", autenticarOpcional, reportes.obter);
// Os técnicos tratam dos reportes, não os criam nem os guardam.
router.post("/", autenticar, exigirPerfil("membro"), receberFoto, reportes.criar);
router.post("/:id/votos", autenticar, reportes.votar);
router.put("/:id/guardar", autenticar, exigirPerfil("membro"), reportes.guardar);
router.delete("/:id/guardar", autenticar, reportes.retirarGuardado);
router.patch("/:id/estado", autenticar, exigirPerfil("tecnico"), reportes.mudarEstado);

module.exports = router;
