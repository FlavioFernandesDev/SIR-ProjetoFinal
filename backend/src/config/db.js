const mongoose = require("mongoose");

async function ligarBaseDados(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error("MONGODB_URI não está definida no ficheiro .env");
  }
  await mongoose.connect(uri);
  console.log("Ligado ao MongoDB");
}

module.exports = { ligarBaseDados };
