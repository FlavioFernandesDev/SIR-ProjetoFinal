const { v2: cloudinary } = require("cloudinary");
const ErroApi = require("../utils/ErroApi");

const PASTA_REPORTES = "fixmycampus/reportes";
const PASTA_PERFIS = "fixmycampus/perfis";
const FORMATOS = ["jpg", "png", "webp"];

// Aceita CLOUDINARY_URL (cloudinary://chave:segredo@nome) ou as três variáveis separadas.
function estaConfigurado() {
  const { CLOUDINARY_URL, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return Boolean(CLOUDINARY_URL || (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET));
}

function configurar() {
  if (process.env.CLOUDINARY_URL) return; // o SDK lê-a sozinho
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// Envia a imagem para o Cloudinary e devolve { url, publicId }.
async function enviarFoto(buffer, pasta = PASTA_REPORTES) {
  if (!estaConfigurado()) {
    throw new ErroApi(503, "O envio de fotos não está configurado no servidor");
  }
  configurar();

  return new Promise((resolve, reject) => {
    const destino = cloudinary.uploader.upload_stream(
      { folder: pasta, resource_type: "image", allowed_formats: FORMATOS },
      (erro, resultado) => (erro ? reject(erro) : resolve({ url: resultado.secure_url, publicId: resultado.public_id }))
    );
    destino.end(buffer);
  });
}

// Usado para não deixar fotos órfãs (o reporte ou o perfil não chegou a ser guardado, ou a foto foi trocada).
async function apagarFoto(publicId) {
  try {
    configurar();
    await cloudinary.uploader.destroy(publicId);
  } catch (erro) {
    console.error("Não foi possível apagar a foto", publicId, erro.message);
  }
}

module.exports = { enviarFoto, apagarFoto, estaConfigurado, PASTA_PERFIS };
