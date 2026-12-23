const Notificacao = require("../models/Notificacao");
const User = require("../models/User");
const { enviarAoUtilizador } = require("../config/tempoReal");

// Avisa o autor e quem guardou o reporte (uma vez cada um). Os técnicos não recebem.
// Nunca falha: o estado já mudou, e um erro aqui não pode fazer parecer que não.
async function notificarMudancaDeEstado(reporte) {
  try {
    const destinatarios = await User.find({
      perfil: "membro",
      $or: [{ _id: reporte.autor }, { guardados: reporte._id }],
    }).distinct("_id");

    const notificacoes = await Notificacao.insertMany(
      destinatarios.map((utilizador) => ({
        utilizador,
        reporte: reporte._id,
        titulo: reporte.titulo,
        estado: reporte.estado,
      }))
    );
    for (const n of notificacoes) enviarAoUtilizador(n.utilizador, "notificacao", n.toJSON());
  } catch (erro) {
    console.error("Falha ao notificar a mudança de estado:", erro.message);
  }
}

module.exports = { notificarMudancaDeEstado };
