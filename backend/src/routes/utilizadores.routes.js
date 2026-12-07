const { Router } = require("express");
const utilizadores = require("../controllers/utilizadores.controller");
const { autenticar, exigirPerfil } = require("../middleware/auth");

const router = Router();

router.use(autenticar, exigirPerfil("tecnico"));

router.get("/", utilizadores.listar);
router.patch("/:id/perfil", utilizadores.alterarPerfil);

module.exports = router;
