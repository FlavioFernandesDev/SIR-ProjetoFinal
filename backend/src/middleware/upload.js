const multer = require("multer");
const ErroApi = require("../utils/ErroApi");

const TAMANHO_MAXIMO = 5 * 1024 * 1024; // 5 MB
const TIPOS_ACEITES = ["image/jpeg", "image/png", "image/webp"];

const receber = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TAMANHO_MAXIMO, files: 1 },
  fileFilter(req, file, cb) {
    if (!TIPOS_ACEITES.includes(file.mimetype)) {
      return cb(new ErroApi(400, "A foto tem de ser JPG, PNG ou WebP"));
    }
    cb(null, true);
  },
}).single("foto");

// O tipo enviado pelo cliente pode ser falso; confirma-se pelos primeiros bytes do ficheiro.
function temAssinaturaDeImagem(buffer) {
  const inicio = (bytes, desde = 0) => bytes.every((b, i) => buffer[desde + i] === b);
  const jpeg = inicio([0xff, 0xd8, 0xff]);
  const png = inicio([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const webp = inicio([0x52, 0x49, 0x46, 0x46]) && inicio([0x57, 0x45, 0x42, 0x50], 8);
  return jpeg || png || webp;
}

// Só atua em pedidos multipart; os pedidos JSON passam sem alterações.
function receberFoto(req, res, next) {
  receber(req, res, (erro) => {
    if (erro instanceof multer.MulterError) {
      if (erro.code === "LIMIT_FILE_SIZE") {
        return next(new ErroApi(413, `A foto não pode ter mais de ${TAMANHO_MAXIMO / 1024 / 1024} MB`));
      }
      if (erro.code === "LIMIT_UNEXPECTED_FILE" || erro.code === "LIMIT_FILE_COUNT") {
        return next(new ErroApi(400, 'Envie apenas uma foto, no campo "foto"'));
      }
      return next(new ErroApi(400, "Pedido de upload inválido"));
    }
    if (erro) return next(erro);

    if (req.file && !temAssinaturaDeImagem(req.file.buffer)) {
      return next(new ErroApi(400, "O ficheiro enviado não é uma imagem JPG, PNG ou WebP válida"));
    }
    next();
  });
}

module.exports = { receberFoto, TAMANHO_MAXIMO, TIPOS_ACEITES };
