const { Router } = require("express");
const notificacoes = require("../controllers/notificacoes.controller");
const { autenticar } = require("../middleware/auth");

const router = Router();

router.use(autenticar);

router.get("/", notificacoes.listar);
router.patch("/lidas", notificacoes.marcarTodasLidas);
router.patch("/:id/lida", notificacoes.marcarLida);

module.exports = router;
