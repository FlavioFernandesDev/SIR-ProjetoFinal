require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const { ligarBaseDados } = require("../src/config/db");
const User = require("../src/models/User");

async function main() {
  const [nome, email, password] = process.argv.slice(2);
  if (!nome || !email || !password) {
    console.log('Uso: npm run criar-tecnico -- "Nome" email@exemplo.pt palavraPasse');
    process.exit(1);
  }

  await ligarBaseDados();

  const existente = await User.findOne({ email: email.toLowerCase() });
  if (existente) {
    existente.perfil = "tecnico";
    await existente.save();
    console.log(`${existente.email} passou a ter perfil de técnico.`);
  } else {
    const tecnico = await User.create({ nome, email, password, perfil: "tecnico" });
    console.log(`Técnico criado: ${tecnico.email}`);
  }
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
