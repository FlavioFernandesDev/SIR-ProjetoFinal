const express = require("express");
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const utilizadoresRoutes = require("./routes/utilizadores.routes");
const { rotaNaoEncontrada, tratarErros } = require("./middleware/erros");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.send("API running");
});

app.use("/api/health", healthRoutes);

app.use("/api/auth", authRoutes);
app.use("/api/utilizadores", utilizadoresRoutes);

app.use(rotaNaoEncontrada);
app.use(tratarErros);

module.exports = app;
