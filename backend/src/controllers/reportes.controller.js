const { obterCampus } = require("../models/Campus");
const Reporte = require("../models/Reporte");
const User = require("../models/User");
const ErroApi = require("../utils/ErroApi");
const cloudinary = require("../config/cloudinary");
const verificacao = require("../config/verificacao");
const { notificarMudancaDeEstado } = require("../utils/notificar");

const LIMITE_POR_OMISSAO = 20;
const LIMITE_MAXIMO = 100;

// Os parâmetros da query podem vir como lista (?bloco=A&bloco=B); só aceitamos um valor de texto.
function filtroDeLista(query, nome, valores) {
  const valor = query[nome];
  if (valor === undefined) return undefined;
  if (typeof valor !== "string" || !valores.includes(valor)) {
    throw new ErroApi(400, `${nome} inválido. Valores possíveis: ${valores.join(", ")}`);
  }
  return valor;
}

// Um ou vários valores: ?estado=Pendente&estado=Em Curso. Devolve sempre uma lista, ou undefined sem filtro.
function filtroDeVarios(query, nome, valores) {
  if (query[nome] === undefined) return undefined;
  const pedidos = [query[nome]].flat();
  if (pedidos.length === 0 || !pedidos.every((v) => typeof v === "string" && valores.includes(v))) {
    throw new ErroApi(400, `${nome} inválido. Valores possíveis: ${valores.join(", ")}`);
  }
  return pedidos;
}

// Ordem das listas (?ordem=); o _id desempata para a paginação ser sempre igual.
const ORDENS = {
  votos: { totalVotos: -1, createdAt: -1, _id: -1 },
  recentes: { createdAt: -1, _id: -1 },
  antigos: { createdAt: 1, _id: 1 },
};

function inteiro(valor, nome, minimo, maximo) {
  const numero = typeof valor === "string" && valor.trim() !== "" ? Number(valor) : NaN;
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
    throw new ErroApi(400, `${nome} tem de ser um número inteiro entre ${minimo} e ${maximo}`);
  }
  return numero;
}

// O piso tem de ser um dos que existem no bloco (ou em algum bloco, se não se filtrar por bloco).
function pisoDaQuery(valor, pisos) {
  const numero = typeof valor === "string" && valor.trim() !== "" ? Number(valor) : NaN;
  if (!pisos.includes(numero)) {
    throw new ErroApi(400, `piso inválido. Valores possíveis: ${pisos.join(", ")}`);
  }
  return numero;
}

// Os valores que os técnicos definiram para as categorias, os blocos e os pisos.
async function valoresDoCampus() {
  const campus = await obterCampus();
  return {
    categorias: campus.categorias.map((c) => c.nome),
    blocos: campus.blocos.map((b) => b.nome),
    pisosDe: (bloco) => {
      const pisos = campus.pisos.filter((p) => !bloco || p.bloco === bloco).map((p) => p.numero);
      return [...new Set(pisos)].sort((a, b) => a - b);
    },
  };
}

function textoOpcional(valor, nome) {
  if (valor !== undefined && typeof valor !== "string") {
    throw new ErroApi(400, `${nome} tem de ser texto`);
  }
  return valor;
}

const eTecnico = (utilizador) => utilizador?.perfil === "tecnico";
const ePrivado = (estado) => Reporte.ESTADOS_PRIVADOS.includes(estado);

// O autor não as vê, para não aprender a contornar a verificação.
function flagsParaTecnicos(reporte, utilizador) {
  if (!eTecnico(utilizador)) return {};
  return { flags: reporte.flags.map(({ motivo, descricao }) => ({ motivo, descricao })) };
}

// Quantas pessoas guardaram cada reporte: Map de id para número (quem não está no mapa tem 0).
async function contarGuardados(ids) {
  const contagens = await User.aggregate([
    { $match: { guardados: { $in: ids } } },
    { $unwind: "$guardados" },
    { $match: { guardados: { $in: ids } } },
    { $group: { _id: "$guardados", total: { $sum: 1 } } },
  ]);
  return new Map(contagens.map((c) => [String(c._id), c.total]));
}

// Junta a cada reporte, só para os técnicos, quantas pessoas o guardaram. Com sessão iniciada, cada reporte diz também
// se o utilizador já votou (para o botão "Também me afeta"), se o tem nos guardados e se é dele (no próprio não se vota).
// A lista de quem votou nunca sai da API; só se consulta aqui, para o próprio utilizador.
async function comContagens(reportes, utilizador) {
  const contagens = eTecnico(utilizador) ? await contarGuardados(reportes.map((r) => r._id)) : null;
  const dados = reportes.map((r) => ({
    ...r.toJSON(),
    ...flagsParaTecnicos(r, utilizador),
    ...(contagens && { totalGuardados: contagens.get(r.id) ?? 0 }),
  }));
  if (!utilizador) return dados;
  const daLista = { _id: { $in: reportes.map((r) => r._id) } };
  const [votados, criados] = await Promise.all([
    Reporte.find({ ...daLista, votos: utilizador._id }).distinct("_id"),
    Reporte.find({ ...daLista, autor: utilizador._id }).distinct("_id"),
  ]);
  const ids = new Set(votados.map(String));
  const meus = new Set(criados.map(String));
  const guardados = new Set(utilizador.guardados.map(String));
  return dados.map((r) => ({ ...r, jaVotei: ids.has(r.id), guardado: guardados.has(r.id), meu: meus.has(r.id) }));
}

// Um reporte por aprovar ou rejeitado só existe para quem o criou e para os técnicos.
function podeVer(reporte, utilizador) {
  if (!ePrivado(reporte.estado) || eTecnico(utilizador)) return true;
  return Boolean(utilizador) && reporte.autor.equals(utilizador._id);
}

// A lista pública e "os meus" são iguais; só muda o filtro extra.
async function listarReportes(req, res, filtroExtra = {}) {
  const filtro = { ...filtroExtra };
  const campus = await valoresDoCampus();

  const bloco = filtroDeLista(req.query, "bloco", campus.blocos);
  if (bloco) filtro["local.bloco"] = bloco;

  if (req.query.piso !== undefined) {
    filtro["local.piso"] = pisoDaQuery(req.query.piso, campus.pisosDe(bloco));
  }

  const estados = filtroDeVarios(req.query, "estado", Reporte.ESTADOS);
  if (estados) filtro.estado = { $in: estados };

  const categorias = filtroDeVarios(req.query, "categoria", campus.categorias);
  if (categorias) filtro.categoria = { $in: categorias };

  const ordem = filtroDeLista(req.query, "ordem", Object.keys(ORDENS)) ?? "votos";

  const pagina = req.query.pagina === undefined ? 1 : inteiro(req.query.pagina, "pagina", 1, Number.MAX_SAFE_INTEGER);
  const limite =
    req.query.limite === undefined ? LIMITE_POR_OMISSAO : inteiro(req.query.limite, "limite", 1, LIMITE_MAXIMO);

  const [total, reportes] = await Promise.all([
    Reporte.countDocuments(filtro),
    Reporte.find(filtro)
      // O reporte é anónimo: o autor nunca sai na API pública.
      .select("-historico -votos -autor")
      .sort(ORDENS[ordem])
      .skip((pagina - 1) * limite)
      .limit(limite),
  ]);

  res.json({ total, pagina, limite, reportes: await comContagens(reportes, req.utilizador) });
}

// Os reportes por aprovar e os rejeitados não entram na lista; os técnicos pedem-nos à parte, com ?estado=.
async function listar(req, res) {
  if ([req.query.estado].flat().some(ePrivado) && !eTecnico(req.utilizador)) {
    throw new ErroApi(403, "Só os técnicos veem os reportes por aprovar ou rejeitados");
  }
  return listarReportes(req, res, { estado: { $nin: Reporte.ESTADOS_PRIVADOS } });
}

// Os reportes de quem tem sessão iniciada (ecrã "Os meus").
async function meus(req, res) {
  return listarReportes(req, res, { autor: req.utilizador.id });
}

// Os reportes que quem tem sessão iniciada guardou (ecrã "Guardados").
async function guardados(req, res) {
  // Um reporte guardado pode ter sido rejeitado depois: aí só o autor o continua a ver.
  return listarReportes(req, res, {
    _id: { $in: req.utilizador.guardados },
    $or: [{ estado: { $nin: Reporte.ESTADOS_PRIVADOS } }, { autor: req.utilizador._id }],
  });
}

// Guardar e retirar podem repetir-se sem efeito: o resultado é sempre o pedido (e nunca há repetidos).
async function guardar(req, res) {
  const reporte = await Reporte.findById(req.params.id).select("autor estado");
  if (!reporte || !podeVer(reporte, req.utilizador)) {
    throw new ErroApi(404, "Reporte não encontrado");
  }
  await User.updateOne({ _id: req.utilizador._id }, { $addToSet: { guardados: req.params.id } });
  res.json({ guardado: true });
}

async function retirarGuardado(req, res) {
  await User.updateOne({ _id: req.utilizador._id }, { $pull: { guardados: req.params.id } });
  res.json({ guardado: false });
}

// Detalhe de um reporte: anónimo (sem autor). No histórico, só os técnicos veem que técnico mudou o estado.
async function respostaDetalhe(reporte, utilizador) {
  await reporte.populate("historico.por", "nome perfil");
  const dados = { ...reporte.toJSON(), ...flagsParaTecnicos(reporte, utilizador) };
  delete dados.autor;
  if (eTecnico(utilizador)) {
    dados.totalGuardados = (await contarGuardados([reporte._id])).get(reporte.id) ?? 0;
  }
  dados.historico = dados.historico.map((entrada) => ({
    ...entrada,
    por: eTecnico(utilizador) && eTecnico(entrada.por) ? entrada.por.nome : undefined,
  }));
  if (utilizador) {
    dados.jaVotei = reporte.votos.some((id) => id.equals(utilizador._id));
    dados.guardado = utilizador.guardados.some((id) => id.equals(reporte._id));
    dados.meu = reporte.autor.equals(utilizador._id);
  }
  return dados;
}

async function obter(req, res) {
  const reporte = await Reporte.findById(req.params.id);
  if (!reporte || !podeVer(reporte, req.utilizador)) {
    throw new ErroApi(404, "Reporte não encontrado");
  }
  res.json({ reporte: await respostaDetalhe(reporte, req.utilizador) });
}

async function enviarFotoDoReporte(ficheiro) {
  try {
    return await cloudinary.enviarFoto(ficheiro.buffer);
  } catch (erro) {
    if (erro instanceof ErroApi) throw erro;
    console.error("Falha ao enviar a foto:", erro.message);
    throw new ErroApi(502, "Não foi possível guardar a foto. Tente novamente");
  }
}

async function criar(req, res) {
  const corpo = req.body || {};
  const local = corpo.local && typeof corpo.local === "object" ? corpo.local : {};

  // Só se copiam os campos permitidos: estado, autor, votos e foto nunca vêm do corpo do pedido
  // (a foto só entra como ficheiro, no campo "foto" de um pedido multipart).
  const reporte = new Reporte({
    titulo: textoOpcional(corpo.titulo, "O título"),
    descricao: textoOpcional(corpo.descricao, "A descrição")?.trim() || undefined,
    categoria: textoOpcional(corpo.categoria, "A categoria"),
    local: {
      bloco: textoOpcional(local.bloco, "O bloco"),
      piso: local.piso,
      sala: textoOpcional(local.sala, "A sala"),
    },
    autor: req.utilizador.id,
    // Quem reporta é o primeiro afetado: o reporte começa com o voto do autor.
    votos: [req.utilizador.id],
    estado: "Em Revisão",
    historico: [{ estado: "Em Revisão", por: req.utilizador.id, nota: "Reporte criado" }],
  });

  // Valida antes de enviar a foto, para não deixar imagens sem reporte.
  await reporte.validate();
  const campus = await valoresDoCampus();
  if (!campus.categorias.includes(reporte.categoria)) {
    throw new ErroApi(400, `A categoria tem de ser uma destas: ${campus.categorias.join(", ")}`);
  }
  if (!campus.blocos.includes(reporte.local.bloco)) {
    throw new ErroApi(400, `O bloco tem de ser um destes: ${campus.blocos.join(", ")}`);
  }
  const pisos = campus.pisosDe(reporte.local.bloco);
  if (!pisos.includes(reporte.local.piso)) {
    throw new ErroApi(400, `O piso tem de ser um destes: ${pisos.join(", ")}`);
  }

  // Ao mesmo tempo, para quem reporta esperar menos. A verificação nunca falha: devolve null.
  const [foto, flags] = await Promise.all([
    req.file ? enviarFotoDoReporte(req.file) : undefined,
    verificacao.verificarReporte(reporte, req.file),
  ]);
  if (foto) {
    reporte.foto = foto.url;
    reporte.fotoId = foto.publicId;
  }

  // Sem suspeitas fica logo aprovado. Com flags, ou se a IA não respondeu, espera por um técnico.
  if (flags?.length === 0) {
    reporte.estado = "Pendente";
    reporte.historico.push({ estado: "Pendente", nota: "Aprovado automaticamente" });
  } else if (flags) {
    reporte.flags = flags;
  }

  try {
    await reporte.save();
  } catch (erro) {
    if (foto) await cloudinary.apagarFoto(foto.publicId);
    throw erro;
  }

  await reporte.populate([
    { path: "autor", select: "nome" },
    { path: "historico.por", select: "nome" },
  ]);
  res.status(201).json({ reporte });
}

// "Também me afeta": votar outra vez retira o voto.
// Cada operação é atómica (a lista de votos e o contador mudam juntos), por isso dois pedidos
// ao mesmo tempo nunca contam o mesmo voto duas vezes.
async function votar(req, res) {
  const utilizadorId = req.utilizador._id;
  const reporte = await Reporte.findById(req.params.id).select("autor estado");
  if (!reporte) {
    throw new ErroApi(404, "Reporte não encontrado");
  }
  if (reporte.autor.equals(utilizadorId)) {
    throw new ErroApi(403, "O autor já conta como afetado e não pode votar no próprio reporte");
  }
  // Por aprovar ou rejeitado não está publicado: não se vota, nem os técnicos.
  if (ePrivado(reporte.estado)) {
    throw new ErroApi(404, "Reporte não encontrado");
  }

  const aberto = { $nin: [...Reporte.ESTADOS_PRIVADOS, "Resolvido"] };
  const abertoESemVoto = { _id: reporte._id, estado: aberto, votos: { $ne: utilizadorId } };
  const adicionado = await Reporte.findOneAndUpdate(
    abertoESemVoto,
    { $addToSet: { votos: utilizadorId }, $inc: { totalVotos: 1 } },
    { returnDocument: "after" }
  );
  if (adicionado) {
    return res.json({ totalVotos: adicionado.totalVotos, jaVotei: true });
  }

  const abertoComVoto = { _id: reporte._id, estado: aberto, votos: utilizadorId };
  const retirado = await Reporte.findOneAndUpdate(
    abertoComVoto,
    { $pull: { votos: utilizadorId }, $inc: { totalVotos: -1 } },
    { returnDocument: "after" }
  );
  if (retirado) {
    return res.json({ totalVotos: retirado.totalVotos, jaVotei: false });
  }

  // Nenhuma das duas atualizações encontrou o reporte aberto: está resolvido.
  throw new ErroApi(409, "Não é possível votar num reporte resolvido");
}

// Mudanças de estado permitidas. Em Revisão → Pendente é aprovar (o reporte passa a público);
// Rejeitar também se pode a partir de Pendente, para o caso de a IA ter aprovado um reporte falso.
const TRANSICOES = {
  "Em Revisão": ["Pendente", "Rejeitado"],
  Pendente: ["Em Curso", "Rejeitado"],
  "Em Curso": ["Resolvido", "Pendente"],
  Resolvido: ["Em Curso"],
  Rejeitado: ["Em Revisão"],
};
// As que voltam atrás (a avaria voltou, ou foi engano) exigem o motivo na nota.
const RECUOS = { "Em Curso": "Pendente", Resolvido: "Em Curso", Rejeitado: "Em Revisão" };
const NOTA_MAXIMA = 300;

// Só técnicos (a rota usa exigirPerfil("tecnico")).
async function mudarEstado(req, res) {
  const corpo = req.body || {};
  const { estado } = corpo;
  if (typeof estado !== "string" || !Reporte.ESTADOS.includes(estado)) {
    throw new ErroApi(400, `estado inválido. Valores possíveis: ${Reporte.ESTADOS.join(", ")}`);
  }

  let nota = textoOpcional(corpo.nota, "A nota");
  nota = nota?.trim() || undefined;
  if (nota && nota.length > NOTA_MAXIMA) {
    throw new ErroApi(400, `A nota não pode ter mais de ${NOTA_MAXIMA} caracteres`);
  }

  const reporte = await Reporte.findById(req.params.id).select("estado");
  if (!reporte) {
    throw new ErroApi(404, "Reporte não encontrado");
  }

  const atual = reporte.estado;
  if (estado === atual) {
    throw new ErroApi(400, `O reporte já está ${atual}`);
  }
  if (!TRANSICOES[atual].includes(estado)) {
    throw new ErroApi(400, `Não é possível passar de ${atual} para ${estado}`);
  }
  if (RECUOS[atual] === estado && !nota) {
    throw new ErroApi(400, `Indique na nota o motivo para voltar a ${estado}`);
  }

  // O filtro pelo estado atual impede que dois técnicos mudem o mesmo reporte ao mesmo tempo
  // a partir de estados diferentes.
  const atualizado = await Reporte.findOneAndUpdate(
    { _id: reporte._id, estado: atual },
    { $set: { estado }, $push: { historico: { estado, por: req.utilizador._id, data: new Date(), nota } } },
    { returnDocument: "after" }
  );
  if (!atualizado) {
    throw new ErroApi(409, "O estado do reporte mudou entretanto. Atualize e tente novamente");
  }
  await notificarMudancaDeEstado(atualizado);

  res.json({ reporte: await respostaDetalhe(atualizado, req.utilizador) });
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Antes de criar um reporte, o frontend pergunta se já existe um aberto no mesmo sítio e categoria,
// para sugerir votar nele em vez de duplicar.
const MAXIMO_SEMELHANTES = 5;

async function semelhantes(req, res) {
  for (const obrigatorio of ["bloco", "piso", "categoria"]) {
    if (req.query[obrigatorio] === undefined) {
      throw new ErroApi(400, `O parâmetro ${obrigatorio} é obrigatório`);
    }
  }

  const campus = await valoresDoCampus();
  const bloco = filtroDeLista(req.query, "bloco", campus.blocos);
  const filtro = {
    estado: { $nin: [...Reporte.ESTADOS_PRIVADOS, "Resolvido"] },
    "local.bloco": bloco,
    "local.piso": pisoDaQuery(req.query.piso, campus.pisosDe(bloco)),
    categoria: filtroDeLista(req.query, "categoria", campus.categorias),
  };

  // A sala é opcional; se vier, compara-se sem distinguir maiúsculas ("a.2.5" = "A.2.5").
  const sala = textoOpcional(req.query.sala, "A sala")?.trim();
  if (sala) {
    filtro["local.sala"] = new RegExp(`^${escaparRegex(sala)}$`, "i");
  }

  const reportes = await Reporte.find(filtro)
    .select("-historico -votos -autor")
    .sort({ totalVotos: -1, createdAt: -1, _id: -1 })
    .limit(MAXIMO_SEMELHANTES);

  res.json({ total: reportes.length, reportes: await comContagens(reportes, req.utilizador) });
}

module.exports = { listar, meus, guardados, guardar, retirarGuardado, obter, criar, votar, mudarEstado, semelhantes };
