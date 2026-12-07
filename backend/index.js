require("dotenv").config({ quiet: true });
const app = require("./src/app");
const { ligarBaseDados } = require("./src/config/db");

const PORT = process.env.PORT || 3000;

ligarBaseDados()
  .then(() => {
    app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("Não foi possível ligar à base de dados:", err.message);
    process.exit(1);
  });
