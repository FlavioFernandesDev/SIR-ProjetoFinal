const { Router } = require("express");
const campus = require("../controllers/campus.controller");
const { autenticar, exigirPerfil } = require("../middleware/auth");

const router = Router();

router.get("/", campus.obter);
router.use(autenticar, exigirPerfil("tecnico"));
router.post("/:tipo", campus.adicionar);
router.patch("/:tipo/:id", campus.alterar);
router.delete("/:tipo/:id", campus.remover);

module.exports = router;
