require("dotenv").config({ quiet: true });
const http = require("node:http");
const app = require("./src/app");
const { ligarBaseDados } = require("./src/config/db");
const { iniciarTempoReal } = require("./src/config/tempoReal");

const PORT = process.env.PORT || 3000;

ligarBaseDados()
  .then(() => {
    const servidor = http.createServer(app);
    iniciarTempoReal(servidor);
    servidor.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("Não foi possível ligar à base de dados:", err.message);
    process.exit(1);
  });
