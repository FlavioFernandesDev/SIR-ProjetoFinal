const { Router } = require("express");
const auth = require("../controllers/auth.controller");
const { autenticar } = require("../middleware/auth");
const { receberFoto } = require("../middleware/upload");

const router = Router();

router.post("/registo", auth.registo);
router.post("/login", auth.login);
router.get("/me", autenticar, auth.obterPerfil);
router.post("/me/confirmar", autenticar, auth.confirmarPassword);
router.patch("/me", autenticar, receberFoto, auth.atualizarPerfil);

module.exports = router;
