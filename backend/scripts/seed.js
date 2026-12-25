require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const { ligarBaseDados } = require("../src/config/db");
const User = require("../src/models/User");
const Reporte = require("../src/models/Reporte");

// Dados de demonstração: identificam-se pelo domínio do email.
// O seed só apaga e recria o que tem este domínio; os outros dados nunca são tocados.
const DOMINIO_DEMO = "demo.fixmycampus.test";
const PASSWORD_DEMO = "demo12345";

const UTILIZADORES = [
  { chave: "tecnico", nome: "Carlos Mendes", perfil: "tecnico" },
  { chave: "ana", nome: "Ana Costa" },
  { chave: "bruno", nome: "Bruno Ferreira" },
  { chave: "carla", nome: "Carla Sousa" },
  { chave: "diogo", nome: "Diogo Martins" },
  { chave: "ines", nome: "Inês Rodrigues" },
  { chave: "joao", nome: "João Pereira" },
];

// `dias`: há quantos dias foi criado. `estados`: [estado, dias depois da criação, nota] pela ordem.
// `votos`: quem mais está afetado (o autor conta sempre como o primeiro voto).
const REPORTES = [
  {
    titulo: "Wi-Fi cai constantemente no bloco A",
    descricao: "A rede eduroam desliga-se de 5 em 5 minutos no piso 1, sobretudo à tarde. Impossível fazer testes online.",
    categoria: "Wi-Fi",
    local: { bloco: "A", piso: 1 },
    autor: "ana",
    votos: ["bruno", "carla", "diogo", "ines", "joao"],
    dias: 12,
    estados: [["Em Curso", 1, "Pedido enviado aos serviços informáticos para verificar o access point"]],
  },
  {
    titulo: "Projetor sem sinal HDMI",
    descricao: "O projetor liga mas não deteta o portátil pelo cabo HDMI. Já se testou com três computadores diferentes.",
    categoria: "Projetor",
    local: { bloco: "A", piso: 2, sala: "A.2.5" },
    autor: "bruno",
    votos: ["ana", "diogo"],
    dias: 9,
    estados: [],
  },
  {
    titulo: "Torneira da casa de banho a pingar",
    descricao: "A torneira do meio na casa de banho masculina não fecha bem e está sempre a pingar.",
    categoria: "Casa de banho",
    local: { bloco: "B", piso: 0 },
    autor: "diogo",
    votos: ["joao"],
    dias: 20,
    estados: [
      ["Em Curso", 2, "Canalizador chamado"],
      ["Resolvido", 5, "Vedante da torneira substituído"],
    ],
  },
  {
    titulo: "Ar condicionado não aquece",
    descricao: "O ar condicionado só deita ar frio. Nas aulas da manhã está muito frio na sala.",
    categoria: "Ar condicionado",
    local: { bloco: "C", piso: 1, sala: "C.1.2" },
    autor: "carla",
    votos: ["ana", "bruno", "ines"],
    dias: 6,
    estados: [["Em Curso", 1, "Aguarda visita da empresa de manutenção"]],
  },
  {
    titulo: "Tomadas sem corrente na fila do fundo",
    descricao: "As tomadas junto às últimas mesas não têm corrente. Quem chega tarde fica sem carregar o portátil.",
    categoria: "Tomada",
    local: { bloco: "B", piso: 2, sala: "B.2.3" },
    autor: "ines",
    votos: ["carla", "diogo", "joao"],
    dias: 4,
    estados: [],
  },
  {
    titulo: "Porta da sala não tranca",
    descricao: "A fechadura da porta está presa e não é possível trancar a sala no fim das aulas.",
    categoria: "Porta",
    local: { bloco: "C", piso: 2, sala: "C.2.4" },
    autor: "joao",
    votos: [],
    dias: 3,
    estados: [],
  },
  {
    titulo: "Wi-Fi lento na biblioteca",
    descricao: "Na zona de estudo do piso 0 a internet está muito lenta e os downloads falham.",
    categoria: "Wi-Fi",
    local: { bloco: "B", piso: 0 },
    autor: "carla",
    votos: ["ana", "bruno", "diogo", "joao"],
    dias: 25,
    estados: [
      ["Em Curso", 1, "A rever a configuração da rede da biblioteca"],
      ["Resolvido", 4, "Access point substituído"],
      ["Em Curso", 15, "A avaria voltou: vários alunos voltaram a reportar lentidão"],
    ],
  },
  {
    titulo: "Lâmpada fundida no corredor",
    descricao: "Uma das lâmpadas do corredor junto às escadas está fundida e fica muito escuro ao fim do dia.",
    categoria: "Outro",
    local: { bloco: "A", piso: 0 },
    autor: "bruno",
    votos: ["ines"],
    dias: 15,
    estados: [
      ["Em Curso", 1, "Pedido à manutenção"],
      ["Resolvido", 2, "Lâmpada substituída"],
    ],
  },
  {
    titulo: "Projetor com imagem amarelada",
    descricao: "As cores do projetor estão todas amareladas e não se percebem os gráficos dos slides.",
    categoria: "Projetor",
    local: { bloco: "C", piso: 1, sala: "C.1.5" },
    autor: "ana",
    votos: ["carla"],
    dias: 2,
    estados: [],
  },
  {
    titulo: "Sem papel nas casas de banho",
    descricao: "As casas de banho femininas do piso 1 estão sem papel desde segunda-feira.",
    categoria: "Casa de banho",
    local: { bloco: "A", piso: 1 },
    autor: "ines",
    votos: ["ana", "carla"],
    dias: 1,
    estados: [],
  },
  {
    titulo: "Ar condicionado com barulho",
    descricao: "O aparelho faz um barulho forte quando liga e atrapalha as aulas.",
    categoria: "Ar condicionado",
    local: { bloco: "B", piso: 3, sala: "B.3.1" },
    autor: "diogo",
    votos: ["bruno"],
    dias: 18,
    estados: [
      ["Em Curso", 3, "Aguarda peça"],
      ["Resolvido", 10, "Ventilador substituído"],
    ],
  },
  {
    titulo: "Tomada partida no laboratório",
    descricao: "A tomada da bancada 4 tem a tampa partida e os fios à vista. Pode ser perigoso.",
    categoria: "Tomada",
    local: { bloco: "C", piso: 0, sala: "Lab 2" },
    autor: "joao",
    votos: ["ana", "bruno", "carla", "diogo"],
    dias: 5,
    estados: [["Em Curso", 0, "Bancada isolada até à reparação"]],
  },
  {
    titulo: "Wi-Fi não chega à sala do piso 3",
    descricao: "No fundo do corredor do piso 3 não há rede nenhuma.",
    categoria: "Wi-Fi",
    local: { bloco: "C", piso: 3, sala: "C.3.6" },
    autor: "bruno",
    votos: ["joao", "ines"],
    dias: 8,
    estados: [],
  },
  {
    titulo: "Porta de emergência difícil de abrir",
    descricao: "A barra antipânico da saída de emergência está presa e é preciso muita força para abrir.",
    categoria: "Porta",
    local: { bloco: "B", piso: 1 },
    autor: "ana",
    votos: ["diogo", "ines", "joao"],
    dias: 10,
    estados: [["Em Curso", 1, "Comunicado à segurança"]],
  },
  {
    titulo: "Quadro interativo não responde ao toque",
    descricao: "O quadro interativo liga mas não reage à caneta nem ao toque.",
    categoria: "Outro",
    local: { bloco: "A", piso: 2, sala: "A.2.1" },
    autor: "carla",
    votos: [],
    dias: 0,
    estados: [],
  },
];

const emailDemo = (chave) => `${chave}@${DOMINIO_DEMO}`;
const DIA = 24 * 60 * 60 * 1000;

// Apaga os dados de demonstração anteriores e cria-os de novo. Devolve quantos criou.
async function semear(agora = new Date()) {
  const antigos = await User.find({ email: new RegExp(`@${DOMINIO_DEMO.replace(/\./g, "\\.")}$`) }).select("_id");
  const idsAntigos = antigos.map((u) => u._id);
  await Reporte.deleteMany({ autor: { $in: idsAntigos } });
  await User.deleteMany({ _id: { $in: idsAntigos } });

  const utilizadores = {};
  for (const { chave, nome, perfil = "membro" } of UTILIZADORES) {
    // Um a um, para cada palavra-passe passar pelo hash do modelo.
    utilizadores[chave] = await User.create({ nome, email: emailDemo(chave), password: PASSWORD_DEMO, perfil });
  }
  const tecnico = utilizadores.tecnico;

  for (const dados of REPORTES) {
    const criadoEm = new Date(agora.getTime() - dados.dias * DIA);
    const autor = utilizadores[dados.autor];

    const historico = [{ estado: "Pendente", por: autor._id, data: criadoEm, nota: "Reporte criado" }];
    for (const [estado, diasDepois, nota] of dados.estados) {
      historico.push({ estado, por: tecnico._id, data: new Date(criadoEm.getTime() + diasDepois * DIA), nota });
    }

    await Reporte.create({
      titulo: dados.titulo,
      descricao: dados.descricao,
      categoria: dados.categoria,
      local: dados.local,
      estado: historico.at(-1).estado,
      autor: autor._id,
      // O autor é o primeiro afetado: conta sempre como um voto.
      votos: [autor._id, ...dados.votos.map((chave) => utilizadores[chave]._id)],
      historico,
      createdAt: criadoEm,
    });
  }

  return { utilizadores: UTILIZADORES.length, reportes: REPORTES.length };
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("O seed não corre em produção (NODE_ENV=production).");
  }

  await ligarBaseDados();
  const criados = await semear();

  console.log(`Dados de demonstração criados: ${criados.utilizadores} utilizadores e ${criados.reportes} reportes.`);
  console.log(`Técnico: ${emailDemo("tecnico")} · Membro: ${emailDemo("ana")} · Palavra-passe: ${PASSWORD_DEMO}`);
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error(err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = { semear, DOMINIO_DEMO, PASSWORD_DEMO, REPORTES, UTILIZADORES };
