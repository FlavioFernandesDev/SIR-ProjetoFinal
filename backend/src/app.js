const express = require("express");
const cors = require("cors");
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const utilizadoresRoutes = require("./routes/utilizadores.routes");
const reportesRoutes = require("./routes/reportes.routes");
const campusRoutes = require("./routes/campus.routes");
const notificacoesRoutes = require("./routes/notificacoes.routes");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./docs/openapi");
const { rotaNaoEncontrada, tratarErros } = require("./middleware/erros");

const app = express();

// O frontend corre noutra origem (localhost:4200 ou o deploy): sem isto o browser bloqueia os pedidos.
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("API running");
});

app.use("/api/health", healthRoutes);

app.use("/api/auth", authRoutes);
app.use("/api/utilizadores", utilizadoresRoutes);
app.use("/api/reportes", reportesRoutes);
app.use("/api/campus", campusRoutes);
app.use("/api/notificacoes", notificacoesRoutes);

// Documentação Swagger. O JSON pode ser importado diretamente no Postman.
app.get("/api-docs.json", (req, res) => res.json(openapi));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use(rotaNaoEncontrada);
app.use(tratarErros);

module.exports = app;
