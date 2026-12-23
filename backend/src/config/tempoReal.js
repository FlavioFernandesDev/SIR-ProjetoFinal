const { Server } = require("socket.io");
const { utilizadorDoToken } = require("../middleware/auth");

let io;

const sala = (utilizadorId) => `utilizador:${utilizadorId}`;

// Liga o Socket.IO ao servidor HTTP. Cada ligação precisa do token da sessão e só recebe o que é desse utilizador.
function iniciarTempoReal(servidor) {
  // Fica dentro de /api para passar pelo mesmo proxy que os pedidos do frontend.
  io = new Server(servidor, { path: "/api/socket.io", cors: { origin: "*" } });

  io.use(async (socket, next) => {
    try {
      const utilizador = await utilizadorDoToken(socket.handshake.auth?.token);
      socket.join(sala(utilizador.id));
      next();
    } catch {
      next(new Error("Sessão inválida ou expirada"));
    }
  });
  return io;
}

// Sem servidor de tempo real (ex.: nos testes da API) não faz nada.
function enviarAoUtilizador(utilizadorId, evento, dados) {
  io?.to(sala(utilizadorId)).emit(evento, dados);
}

module.exports = { iniciarTempoReal, enviarAoUtilizador };
