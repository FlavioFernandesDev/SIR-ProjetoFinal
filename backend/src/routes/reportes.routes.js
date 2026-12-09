const { Router } = require("express");
const reportes = require("../controllers/reportes.controller");
const { autenticar } = require("../middleware/auth");

const router = Router();

router.get("/", reportes.listar);
router.get("/meus", autenticar, reportes.meus); // antes de /:id, senão "meus" era tratado como um id
router.get("/:id", reportes.obter);
router.post("/", autenticar, reportes.criar);

module.exports = router;
