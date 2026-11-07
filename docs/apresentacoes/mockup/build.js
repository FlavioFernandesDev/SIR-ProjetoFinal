// FixMyCampus — Pitch Fase 1 (G07) · deck v3 sobre o template IPVC/ESTG (4:3)
const pptxgen = require('pptxgenjs');
const path = require('path');
// Opcional: escreve as cores do THEME no tema do .pptx (sem isto, as cores de esquema usam a paleta Office).
// Indicar o caminho com APPLY_THEME=/caminho/para/apply_theme.js
let applyTheme = null;
try { ({ applyTheme } = require(process.env.APPLY_THEME || './apply_theme.js')); } catch { /* opcional */ }

const OUT = process.argv[2] || 'FixMyCampus-Pitch-G07-v3.pptx';
const A = (f) => path.join(__dirname, 'assets', f);

const THEME = {
  name: 'IPVC FixMyCampus',
  headFontFace: 'Arial',
  bodyFontFace: 'Arial',
  colors: {
    dk1: '141414', lt1: 'FFFFFF', dk2: '3C3C3C', lt2: 'F3F3F1',
    accent1: 'FF3300', // laranja-vermelho do cabeçalho do template
    accent2: 'E41917', // vermelho IPVC (pendente)
    accent3: 'F3AB00', // amarelo IPVC (em análise)
    accent4: '009877', // verde IPVC (resolvido)
    accent5: '004899', // azul IPVC
    accent6: '888585', // cinza IPVC
    hlink: '004899', folHlink: '888585',
  },
};

const pres = new pptxgen();
pres.defineLayout({ name: 'IPVC_4x3', width: 10, height: 7.5 });
pres.layout = 'IPVC_4x3';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'FixMyCampus — Pitch Fase 1 (G07)';
pres.author = 'G07 — Afonso Barbosa, Henrique Siano Fernandes, Flávio Fernandes';
pres.subject = 'Sistemas de Informação em Rede 2026/27 — IPVC/ESTG';
const C = pres.SchemeColor;
const INK = C.text1, MUTED = C.accent6, ACC = C.accent1, TINT = C.background2;
const HAIR = 'DEDEDA'; // linhas finas (só hex aceite em line)

// ---------- glifos da marca IPVC (ponto + traço) ----------
const GLYPH_AR = 240 / 72;
const STRIP = ['dash-141414', 'wave-004899', 'dash-141414', 'dash-141414', 'arches-009877', 'dash-141414', 'dash-141414',
  'square-F3AB00', 'dash-141414', 'dash-141414', 'zigzag-E41917', 'dash-141414', 'dash-141414', 'zigzag-E0AEB3',
  'dash-141414', 'dash-141414', 'wave-888585'];
const stripObjects = () => {
  const x0 = 0.32, total = 9.36, n = STRIP.length, cell = total / n, gw = cell * 0.86, gh = gw / GLYPH_AR;
  return STRIP.map((g, i) => ({ image: { x: x0 + i * cell, y: 1.04, w: gw, h: gh, path: A(`g-${g}.png`) } }));
};

// ---------- layouts ----------
pres.defineSlideMaster({
  title: 'IPVC_CONTEUDO',
  background: { color: 'FFFFFF' },
  objects: [
    { line: { x: 0.27, y: 0, w: 0, h: 0.84, line: { color: '141414', width: 1 } } },
    { text: { text: 'SISTEMAS DE INFORMAÇÃO EM REDE – PROJETO G07 – FIXMYCAMPUS',
      options: { x: 0.42, y: 0.2, w: 6.7, h: 0.3, margin: 0, fontFace: 'Arial', fontSize: 12, bold: true, color: 'FF3300', valign: 'middle' } } },
    { image: { x: 7.19, y: 0.01, w: 2.82, h: 0.7, path: A('image6.png') } },
    { text: { text: 'Licenciatura em Engenharia Informática',
      options: { x: 6.0, y: 0.7, w: 3.75, h: 0.22, margin: 0, fontFace: 'Arial', fontSize: 9, color: '3C3C3C', align: 'right', valign: 'middle' } } },
    ...stripObjects(),
    { image: { x: 0, y: 6.91, w: 10, h: 0.28, path: A('image4.png') } },
    { image: { x: 0.26, y: 7.1, w: 0.6, h: 0.22, path: A('image5.png') } },
    { text: { text: 'Afonso Barbosa · Henrique Siano Fernandes · Flávio Fernandes  |  Sistemas de Informação em Rede 2026/27 · Pitch Fase 1 · G07',
      options: { x: 0.95, y: 7.1, w: 7.9, h: 0.22, margin: 0, fontFace: 'Arial', fontSize: 8, color: '3C3C3C', valign: 'middle' } } },
    { placeholder: { options: { name: 'title', type: 'title', x: 0.34, y: 0.56, w: 5.6, h: 0.42, margin: 0,
      fontFace: 'Arial', fontSize: 20, bold: true, color: INK, align: 'left', valign: 'middle' }, text: '' } },
  ],
  slideNumber: { x: 9.15, y: 7.1, w: 0.6, h: 0.22, fontFace: 'Arial', fontSize: 9, color: '3C3C3C', align: 'right' },
});

pres.defineSlideMaster({
  title: 'IPVC_ESCURO',
  background: { color: '000000' },
  objects: [
    { image: { x: 3.3, y: 0.42, w: 3.4, h: 3.4 / (664 / 165), path: A('image2.png') } },
    { image: { x: 0.3, y: 2.2, w: 9.4, h: 9.4 * 620 / 1800, path: A('pattern-dark.png') } },
  ],
});

const sectionTitle = (n, label) => [
  { text: '■ ', options: { color: 'C00000' } },
  { text: `${n}. ${label}` },
];
const T = (slide, text, o) => slide.addText(text, { isTextBox: true, margin: 0, fontFace: 'Arial', color: INK, valign: 'top', ...o });

// ======================================================================
// 1 · CAPA
// ======================================================================
pres.addSection({ title: 'Pitch' });
{
  const s = pres.addSlide({ masterName: 'IPVC_ESCURO', sectionTitle: 'Pitch' });
  T(s, 'SISTEMAS DE INFORMAÇÃO EM REDE  ·  PROJETO COLABORATIVO — PITCH FASE 1',
    { x: 0.5, y: 1.55, w: 9, h: 0.3, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center', objectName: 'UC' });
  T(s, 'FixMyCampus', { x: 2.0, y: 3.12, w: 6.0, h: 0.8, fontSize: 46, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', objectName: 'Nome' });
  T(s, 'Reportar avarias do campus. Priorizar em conjunto.',
    { x: 2.0, y: 3.98, w: 6.0, h: 0.4, fontSize: 15, color: 'BDBDBD', align: 'center', valign: 'middle', objectName: 'Tagline' });
  T(s, [
    { text: '33157 – Afonso Freitas Barbosa', options: { breakLine: true } },
    { text: '33393 – Henrique Siano Fernandes', options: { breakLine: true } },
    { text: '33215 – Flávio Fernandes' },
  ], { x: 0.95, y: 5.85, w: 4.2, h: 0.85, fontSize: 11, color: 'FFFFFF', paraSpaceAfter: 3, objectName: 'Autores' });
  T(s, [
    { text: 'Docente: Prof. Pedro Miguel Moreira', options: { breakLine: true } },
    { text: 'Grupo G07  ·  9 de novembro de 2026', options: { breakLine: true } },
    { text: 'Licenciatura em Engenharia Informática' },
  ], { x: 5.0, y: 5.85, w: 4.05, h: 0.85, fontSize: 11, color: 'FFFFFF', align: 'right', paraSpaceAfter: 3, objectName: 'Docente' });
  s.addNotes(
`AFONSO · 0:00–0:18 (18 s)

«Boa tarde. Pergunta rápida: quem aqui já teve uma aula em que o projetor ou o Wi‑Fi falhou?»
[esperar mãos]
«E quem disso reportou a alguém?»
[mãos não sobem]
«Acabaram de confirmar o nosso inquérito: 89% não reporta. Somos o G07 — Afonso, Henrique e Flávio — e isto é o FixMyCampus.»

[PLANO B, se a sala estiver morta: «Boa tarde. O projetor desta sala funciona — hoje tivemos sorte. Mas no dia em que avariar: quem sabe para onde ir reportar? Ninguém. Somos o G07 — e isto é o FixMyCampus.»]

[Olhar para a sala nas duas perguntas; sorrir; só depois avançar. Não ler o slide.]`);
}

// ======================================================================
// 2 · PROBLEMA
// ======================================================================
{
  const s = pres.addSlide({ masterName: 'IPVC_CONTEUDO', sectionTitle: 'Pitch' });
  s.addText(sectionTitle(1, 'Problema'), { placeholder: 'title' });

  T(s, 'Perguntámos a 19 pessoas do campus: 16 estudantes e 3 técnicos/auxiliares.',
    { x: 0.5, y: 1.42, w: 9, h: 0.3, fontSize: 12, color: MUTED, objectName: 'Contexto' });

  // herói
  T(s, '89%', { x: 0.42, y: 1.78, w: 4.7, h: 1.55, fontSize: 118, bold: true, color: ACC, valign: 'middle', objectName: 'Heroi' });
  T(s, 'viram uma avaria e não a reportaram',
    { x: 0.5, y: 3.38, w: 4.6, h: 0.82, fontSize: 22, bold: true, objectName: 'HeroiLegenda' });
  // 18 pontos = 18 pessoas que viram uma avaria; 2 reportaram
  const d = 0.2, g = 0.052;
  for (let i = 0; i < 18; i++) {
    s.addShape(pres.shapes.OVAL, { x: 0.5 + i * (d + g), y: 4.32, w: d, h: d,
      fill: { color: i < 16 ? ACC : 'D4D4D0' }, line: { type: 'none' }, objectName: `Pessoa${i + 1}` });
  }
  T(s, '16 de 18 — cada ponto é uma pessoa que encontrou uma avaria',
    { x: 0.5, y: 4.62, w: 4.6, h: 0.26, fontSize: 10.5, color: MUTED, objectName: 'PontosLegenda' });

  // coluna direita
  const R = 5.65;
  T(s, '95%', { x: R, y: 1.82, w: 1.6, h: 0.62, fontSize: 38, bold: true, valign: 'middle', objectName: 'Stat95' });
  T(s, 'encontraram uma avaria nos últimos 6 meses (18 de 19)',
    { x: R + 1.65, y: 1.86, w: 2.25, h: 0.6, fontSize: 11.5, color: '3C3C3C', valign: 'middle', objectName: 'Stat95Leg' });
  T(s, '58%', { x: R, y: 2.68, w: 1.6, h: 0.62, fontSize: 38, bold: true, valign: 'middle', objectName: 'Stat58' });
  T(s, 'deram 1 em 5 a «sei a quem reportar» (11 de 19)',
    { x: R + 1.65, y: 2.72, w: 2.25, h: 0.6, fontSize: 11.5, color: '3C3C3C', valign: 'middle', objectName: 'Stat58Leg' });

  T(s, 'O que mais avaria', { x: R, y: 3.62, w: 3.8, h: 0.28, fontSize: 12, bold: true, objectName: 'BarrasTitulo' });
  const bars = [['Wi‑Fi', 78], ['Casas de banho', 72], ['Projetores', 39], ['Tomadas', 39]];
  bars.forEach(([lab, v], i) => {
    const y = 4.0 + i * 0.31, bx = R + 1.35, bw = 1.95 * v / 78;
    T(s, lab, { x: R, y, w: 1.3, h: 0.22, fontSize: 11, color: '3C3C3C', valign: 'middle', objectName: `Barra${i}Lab` });
    s.addShape(pres.shapes.RECTANGLE, { x: bx, y: y + 0.03, w: bw, h: 0.16, fill: { color: i === 0 ? INK : '9A9A96' }, line: { type: 'none' }, objectName: `Barra${i}` });
    T(s, `${v}%`, { x: bx + bw + 0.07, y, w: 0.5, h: 0.22, fontSize: 11, bold: true, valign: 'middle', objectName: `Barra${i}Val` });
  });

  // conclusão
  T(s, [
    { text: 'Toda a gente vê. Quase ninguém reporta.', options: { breakLine: true } },
    { text: 'E ninguém sabe o que é prioritário.', options: { color: ACC } },
  ], { x: 0.5, y: 5.3, w: 9, h: 0.8, fontSize: 20, bold: true, valign: 'middle', objectName: 'Conclusao' });
  T(s, 'Fonte: inquérito anónimo do G07 (Google Forms), n = 19. Categorias em % dos 18 que encontraram avaria. O inquérito não mediu tempos de resolução.',
    { x: 0.5, y: 6.3, w: 9, h: 0.4, fontSize: 9, color: MUTED, objectName: 'Fonte' });

  s.addNotes(
`AFONSO · 0:18–0:50 (32 s)

«Fomos perguntar. Inquérito anónimo, 19 respostas: 16 estudantes e 3 técnicos e auxiliares.
18 em 19 encontraram uma avaria nos últimos seis meses — sobretudo Wi‑Fi e casas de banho.
Mas o número que nos fez avançar é este: dos 18 que viram uma avaria, 16 não a reportaram. [apontar para os pontos]
E não é desinteresse: 11 em 19 deram nota 1 em 5 a saber a quem reportar.
Toda a gente vê. Quase ninguém reporta. E ninguém sabe o que é prioritário.»

PASSAGEM → Henrique: «Então, como é que se muda isto?»

RIGOR (não dizer em voz alta): o inquérito NÃO mediu tempo de resolução (pergunta 6 sem respostas). Não afirmar "demoram meses" como dado. Ainda não há respostas de docentes.`);
}

// ======================================================================
// 3 · SOLUÇÃO
// ======================================================================
{
  const s = pres.addSlide({ masterName: 'IPVC_CONTEUDO', sectionTitle: 'Pitch' });
  s.addText(sectionTitle(2, 'Solução'), { placeholder: 'title' });

  T(s, 'Um sítio único para reportar avarias, onde a comunidade decide com votos o que se resolve primeiro.',
    { x: 0.5, y: 1.45, w: 9, h: 0.95, fontSize: 22, bold: true, objectName: 'Proposta' });

  const steps = [
    ['zigzag-E41917', 'Reportar', 'Foto, bloco, piso e sala. Menos de 30 segundos, no telemóvel, sem instalar nada.'],
    ['square-F3AB00', 'Votar', 'Já está reportada? Não duplicas: carregas em «Também me afeta» e a prioridade sobe.'],
    ['dash-009877', 'Acompanhar', 'Pendente, em análise, resolvido. O estado é público e muda em tempo real.'],
  ];
  steps.forEach(([gl, h, txt], i) => {
    const x = 0.5 + i * 3.1;
    s.addImage({ path: A(`g-${gl}.png`), x, y: 2.68, w: 1.25, h: 1.25 / GLYPH_AR, objectName: `Glifo${i + 1}` });
    T(s, `${i + 1}`, { x, y: 3.2, w: 0.35, h: 0.45, fontSize: 13, bold: true, color: MUTED, valign: 'middle', objectName: `Passo${i + 1}Num` });
    T(s, h, { x: x + 0.32, y: 3.2, w: 2.4, h: 0.45, fontSize: 22, bold: true, valign: 'middle', objectName: `Passo${i + 1}` });
    T(s, txt, { x, y: 3.72, w: 2.75, h: 1.0, fontSize: 13, color: '3C3C3C', objectName: `Passo${i + 1}Texto` });
  });

  s.addShape(pres.shapes.RECTANGLE, { x: 0.32, y: 5.0, w: 9.36, h: 1.72, fill: { color: TINT }, line: { type: 'none' }, objectName: 'FaixaColab' });
  T(s, 'A parte colaborativa', { x: 0.6, y: 5.18, w: 5.6, h: 0.28, fontSize: 11.5, bold: true, color: MUTED, objectName: 'ColabTit' });
  T(s, 'Um duplicado deixa de ser ruído e passa a ser um voto. Quanto mais gente participa, mais certa fica a fila de prioridades.',
    { x: 0.6, y: 5.5, w: 5.75, h: 1.0, fontSize: 16, bold: true, objectName: 'ColabTxt' });
  T(s, '74%', { x: 6.75, y: 5.12, w: 2.8, h: 0.8, fontSize: 48, bold: true, color: ACC, valign: 'middle', objectName: 'Stat74' });
  T(s, 'usariam a aplicação — 14 de 19 deram 4 ou 5 em 5. Reportar com foto foi o mais pedido (89%).',
    { x: 6.75, y: 5.92, w: 2.75, h: 0.7, fontSize: 10.5, color: '3C3C3C', objectName: 'Stat74Leg' });

  s.addNotes(
`HENRIQUE · 0:50–1:20 (30 s)

«O FixMyCampus é esse sítio único. Três passos.
Reportar: foto, bloco, piso e sala — menos de 30 segundos, no telemóvel.
Votar: se a avaria já existe, não duplicas; carregas em "Também me afeta" e a prioridade sobe.
Acompanhar: o estado é público, de pendente a resolvido.
Um duplicado deixa de ser ruído e passa a ser um voto. E 14 em 19 inquiridos disseram que a usariam.»

[Detalhe que podem notar: os glifos são os da marca IPVC — a linha só fica direita quando a avaria está resolvida.]

Dados de apoio: foto 89% (17/19) · ver estado 63% (12/19) · votar 47% (9/19).`);
}

// ======================================================================
// 4 · PROTÓTIPO
// ======================================================================
{
  const s = pres.addSlide({ masterName: 'IPVC_CONTEUDO', sectionTitle: 'Pitch' });
  s.addText(sectionTitle(3, 'Protótipo'), { placeholder: 'title' });

  T(s, 'Do corredor ao «resolvido», em três ecrãs', { x: 0.5, y: 1.42, w: 6.2, h: 0.42, fontSize: 20, bold: true, valign: 'middle', objectName: 'Titulo' });
  T(s, 'Mockup ilustrativo · dados fictícios', { x: 6.6, y: 1.48, w: 2.9, h: 0.3, fontSize: 10, color: MUTED, align: 'right', valign: 'middle', objectName: 'Aviso' });

  const PH = 4.05, PW = PH * 1242 / 2604;
  const xs = [0.72, 3.98, 7.24];
  const phones = ['feed', 'report', 'detail'];
  const labels = [
    ['1  Ver', 'Avarias do teu bloco, ordenadas por votos'],
    ['2  Reportar', 'Foto + local; se já existir, vota em vez de duplicar'],
    ['3  Acompanhar', 'Estado e resposta dos serviços, ao vivo'],
  ];
  phones.forEach((p, i) => {
    s.addImage({ path: A(`phone-${p}.png`), x: xs[i], y: 1.98, w: PW, h: PH, altText: `Mockup do ecrã ${labels[i][0]}`, objectName: `Telemovel${i + 1}` });
    T(s, [
      { text: labels[i][0], options: { bold: true, fontSize: 12.5, color: INK, breakLine: true } },
      { text: labels[i][1], options: { fontSize: 10.5, color: '3C3C3C' } },
    ], { x: xs[i] + PW / 2 - 1.5, y: 6.12, w: 3.0, h: 0.72, align: 'center', objectName: `Legenda${i + 1}` });
    if (i < 2) T(s, '→', { x: xs[i] + PW + 0.3, y: 3.75, w: 0.5, h: 0.5, fontSize: 24, color: MUTED, align: 'center', valign: 'middle', objectName: `Seta${i + 1}` });
  });

  s.addNotes(
`HENRIQUE · 1:20–1:55 (35 s)

«É assim que o imaginamos — é uma web app mobile‑first, abre no browser.
No primeiro ecrã vês as avarias do teu bloco, ordenadas por votos.
Para reportar, tiras a foto e escolhes o local — e se alguém já reportou o mesmo naquela sala, a app sugere votar em vez de duplicar.
No detalhe vês em que fase está e a resposta dos serviços.
São mockups com dados fictícios: o fluxo é o que vamos validar com utilizadores.»

PASSAGEM → Flávio: «Quem está envolvido — e com o quê se constrói?»

[Se houver protótipo navegável no telemóvel, mostrar 5 s no máximo. Não fazer tour ecrã a ecrã.]`);
}

// ======================================================================
// 5 · STAKEHOLDERS
// ======================================================================
{
  const s = pres.addSlide({ masterName: 'IPVC_CONTEUDO', sectionTitle: 'Pitch' });
  s.addText(sectionTitle(4, 'Stakeholders e utilizadores'), { placeholder: 'title' });

  T(s, 'Já ouvimos 19 pessoas. Falta quem recebe os reportes.', { x: 0.5, y: 1.42, w: 9, h: 0.42, fontSize: 20, bold: true, valign: 'middle', objectName: 'Titulo' });

  const X0 = 0.5, CW = [2.25, 1.95, 1.2, 1.2, 1.2, 1.2];
  const cx = CW.reduce((a, w, i) => (a.push(i ? a[i - 1] + CW[i - 1] : X0), a), []);
  const HY = 2.05, RY = 2.45, RH = 0.66;
  // coluna da fase atual
  s.addShape(pres.shapes.RECTANGLE, { x: cx[2], y: HY - 0.05, w: CW[2], h: 0.4 + RH * 5 + 0.05, fill: { color: TINT }, line: { type: 'none' }, objectName: 'FaseAtual' });
  const heads = ['', 'Papel na app', 'Fase 1\npitch (agora)', 'Fase 2\ndesenvolver', 'Fase 3\npares testam', 'Fase 4\nteste final'];
  heads.forEach((h, i) => h && T(s, h, { x: cx[i] + 0.08, y: HY, w: CW[i] - 0.1, h: 0.38, fontSize: 9.5, bold: true, color: MUTED, valign: 'bottom', objectName: `Cab${i}` }));

  const F = 'f', P = 'p';
  const rows = [
    ['Estudantes', '16 inquiridos', 'Reportam e votam', [[F, 'Inquérito'], [P, 'Validar mockup'], [P, 'Colegas testam'], [P, 'Teste final']]],
    ['Técnicos e auxiliares', '3 inquiridos', 'Mudam o estado', [[F, 'Inquérito'], [P, 'Definir estados'], null, [P, 'Testar perfil técnico']]],
    ['Docentes', '0 respostas (ainda)', 'Reportam nas salas', [[P, 'Convidar'], [P, 'Inquérito'], null, [P, 'Teste final']]],
    ['Serviços técnicos', 'por contactar', 'Recebem a fila priorizada', [null, [P, 'Reunião: quem trata o quê'], null, [P, 'Validar a fila']]],
    ['Delegados de turma', 'por contactar', 'Divulgam e recolhem pedidos', [null, [P, 'Divulgar'], [P, 'Recrutar testers'], [P, 'Recrutar testers']]],
  ];
  rows.forEach(([name, sub, role, cells], r) => {
    const y = RY + r * RH;
    s.addShape(pres.shapes.LINE, { x: X0, y, w: 9.0, h: 0, line: { color: HAIR, width: 0.75 }, objectName: `Linha${r}` });
    T(s, [
      { text: name, options: { bold: true, fontSize: 12.5, color: INK, breakLine: true } },
      { text: sub, options: { fontSize: 9.5, color: r === 2 ? ACC : MUTED } },
    ], { x: cx[0], y: y + 0.08, w: CW[0] - 0.1, h: RH - 0.12, valign: 'middle', objectName: `Stk${r}` });
    T(s, role, { x: cx[1] + 0.08, y: y + 0.08, w: CW[1] - 0.15, h: RH - 0.12, fontSize: 10.5, color: '3C3C3C', valign: 'middle', objectName: `Papel${r}` });
    cells.forEach((c, k) => {
      if (!c) return;
      const x = cx[2 + k] + 0.1;
      s.addShape(pres.shapes.OVAL, { x, y: y + 0.13, w: 0.15, h: 0.15,
        fill: c[0] === F ? { color: ACC } : { color: 'FFFFFF' }, line: { color: c[0] === F ? 'FF3300' : '141414', width: 1.25 }, objectName: `Ponto${r}_${k}` });
      T(s, c[1], { x, y: y + 0.31, w: CW[2 + k] - 0.15, h: RH - 0.33, fontSize: 9.5, color: c[0] === F ? INK : '3C3C3C', bold: c[0] === F, objectName: `Acao${r}_${k}` });
    });
  });
  s.addShape(pres.shapes.LINE, { x: X0, y: RY + 5 * RH, w: 9.0, h: 0, line: { color: HAIR, width: 0.75 }, objectName: 'LinhaFim' });

  // legenda
  const LY = RY + 5 * RH + 0.16;
  s.addShape(pres.shapes.OVAL, { x: 0.5, y: LY + 0.05, w: 0.13, h: 0.13, fill: { color: ACC }, line: { color: 'FF3300', width: 1.25 }, objectName: 'LegFeito' });
  T(s, 'feito', { x: 0.7, y: LY, w: 0.6, h: 0.24, fontSize: 10, color: '3C3C3C', valign: 'middle', objectName: 'LegFeitoTxt' });
  s.addShape(pres.shapes.OVAL, { x: 1.3, y: LY + 0.05, w: 0.13, h: 0.13, fill: { color: 'FFFFFF' }, line: { color: '141414', width: 1.25 }, objectName: 'LegPlan' });
  T(s, 'planeado', { x: 1.5, y: LY, w: 0.9, h: 0.24, fontSize: 10, color: '3C3C3C', valign: 'middle', objectName: 'LegPlanTxt' });
  T(s, [
    { text: 'Próximo passo: ', options: { bold: true } },
    { text: 'perceber com os serviços técnicos da escola quem recebe hoje estes pedidos.' },
  ], { x: 2.6, y: LY - 0.02, w: 6.9, h: 0.3, fontSize: 11, align: 'right', valign: 'middle', objectName: 'Proximo' });

  s.addNotes(
`FLÁVIO · 1:55–2:20 (25 s)

«Estudantes e docentes reportam e votam; técnicos e auxiliares mudam o estado.
Já ouvimos 16 estudantes e 3 técnicos. Docentes ainda não responderam — é a primeira coisa a corrigir.
O passo mais importante da Fase 2 é falar com os serviços técnicos: perceber quem recebe hoje estes pedidos e como querem receber a fila.
Na Fase 4 testamos com todos.»

[A coluna sombreada é onde estamos: Fase 1.]`);
}

// ======================================================================
// 6 · TECNOLOGIAS
// ======================================================================
{
  const s = pres.addSlide({ masterName: 'IPVC_CONTEUDO', sectionTitle: 'Pitch' });
  s.addText(sectionTitle(5, 'Tecnologias e viabilidade'), { placeholder: 'title' });

  T(s, 'Cada tecnologia responde a uma necessidade', { x: 0.5, y: 1.42, w: 9, h: 0.42, fontSize: 20, bold: true, valign: 'middle', objectName: 'Titulo' });
  T(s, 'A aplicação precisa de…', { x: 0.5, y: 1.98, w: 4.4, h: 0.26, fontSize: 9.5, bold: true, color: MUTED, objectName: 'CabNec' });
  T(s, 'Por isso usamos', { x: 5.35, y: 1.98, w: 4.1, h: 0.26, fontSize: 9.5, bold: true, color: MUTED, objectName: 'CabTec' });

  const rows = [
    ['reportar no corredor, sem instalar nada', 'PWA mobile‑first', 'câmara e localização pelo browser'],
    ['uma API para estudantes e técnicos', 'Node.js + Express', 'API REST'],
    ['guardar foto + local + votos + histórico', 'MongoDB', 'um documento por reporte'],
    ['ver votos e estados mudar sem recarregar', 'Socket.IO', 'atualizações em tempo real'],
    ['um voto por pessoa; só técnicos mudam o estado', 'Autenticação JWT', 'perfis membro e técnico'],
    ['estar acessível por URL na Fase 3', 'Render + MongoDB Atlas', 'deploy em planos gratuitos'],
  ];
  const Y0 = 2.3, RH = 0.46;
  rows.forEach(([need, tech, why], i) => {
    const y = Y0 + i * RH;
    s.addShape(pres.shapes.LINE, { x: 0.5, y, w: 9.0, h: 0, line: { color: HAIR, width: 0.75 }, objectName: `Linha${i}` });
    T(s, need, { x: 0.5, y, w: 4.5, h: RH, fontSize: 12.5, color: '3C3C3C', valign: 'middle', objectName: `Nec${i}` });
    T(s, '→', { x: 4.95, y, w: 0.35, h: RH, fontSize: 13, color: MUTED, valign: 'middle', objectName: `Seta${i}` });
    T(s, [
      { text: tech, options: { bold: true, fontSize: 13, color: INK } },
      { text: `   ${why}`, options: { fontSize: 10, color: MUTED } },
    ], { x: 5.35, y, w: 4.2, h: RH, valign: 'middle', objectName: `Tec${i}` });
  });
  s.addShape(pres.shapes.LINE, { x: 0.5, y: Y0 + 6 * RH, w: 9.0, h: 0, line: { color: HAIR, width: 0.75 }, objectName: 'LinhaFim' });

  const BY = 5.35, BH = 1.2;
  s.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: BY, w: 4.4, h: BH, fill: { color: TINT }, line: { type: 'none' }, objectName: 'CaixaCore' });
  T(s, [
    { text: 'Núcleo — garantido na Fase 2', options: { bold: true, fontSize: 12, color: INK, breakLine: true } },
    { text: 'Login · reportar com foto e local · votar · estados em tempo real · deploy', options: { fontSize: 12.5, color: '3C3C3C' } },
  ], { x: 0.72, y: BY + 0.18, w: 4.0, h: BH - 0.3, paraSpaceAfter: 6, objectName: 'Core' });
  s.addShape(pres.shapes.RECTANGLE, { x: 5.1, y: BY, w: 4.4, h: BH, fill: { color: 'FFFFFF' }, line: { color: '9A9A96', width: 1, dashType: 'dash' }, objectName: 'CaixaHip' });
  T(s, [
    { text: 'Hipóteses — só se os utilizadores pedirem', options: { bold: true, fontSize: 12, color: INK, breakLine: true } },
    { text: 'Urgência de segurança · notificações · estado «duplicado» · mapa por piso · painel dos serviços', options: { fontSize: 12.5, color: '3C3C3C' } },
  ], { x: 5.32, y: BY + 0.18, w: 4.0, h: BH - 0.3, paraSpaceAfter: 6, objectName: 'Hipoteses' });

  s.addNotes(
`FLÁVIO · 2:20–2:45 (25 s)

«Escolhemos cada tecnologia a partir de uma necessidade.
PWA, porque o reporte acontece no corredor e ninguém vai instalar uma app para isso.
Node e Express com uma API REST, que serve estudantes e técnicos.
MongoDB, porque um reporte é naturalmente um documento: foto, local, votos e histórico.
Socket.IO para ver votos e estados mudar ao vivo. Login com dois perfis.
À esquerda, o núcleo que garantimos; à direita, o que ainda são hipóteses.»

[Todos os requisitos obrigatórios do enunciado estão cobertos: REST, MongoDB, Node/Express, auth, tempo real, deploy.]`);
}

// ======================================================================
// 7 · FECHO
// ======================================================================
{
  const s = pres.addSlide({ masterName: 'IPVC_ESCURO', sectionTitle: 'Pitch' });
  T(s, [
    { text: 'uma avaria ', options: { color: 'FFFFFF' } },
    { text: 'reportada', options: { color: 'FFFFFF', bold: true, breakLine: true } },
    { text: 'é um ● de partida', options: { color: 'FFFFFF' } },
  ], { x: 2.0, y: 3.0, w: 6.0, h: 1.75, fontSize: 32, align: 'center', valign: 'middle', lineSpacingMultiple: 1.05, objectName: 'Fecho' });
  T(s, 'Obrigado. Perguntas?', { x: 0.5, y: 5.55, w: 9, h: 0.5, fontSize: 22, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', objectName: 'Perguntas' });
  T(s, 'G07 · FixMyCampus · Afonso Barbosa · Henrique Siano Fernandes · Flávio Fernandes',
    { x: 0.5, y: 6.12, w: 9, h: 0.3, fontSize: 11, color: 'BDBDBD', align: 'center', valign: 'middle', objectName: 'Grupo' });
  T(s, 'www.ipvc.pt', { x: 3.5, y: 6.85, w: 3, h: 0.3, fontSize: 11, color: '888585', align: 'center', valign: 'middle', objectName: 'Site' });
  s.addNotes(
`FLÁVIO · 2:45–2:52 (7 s)

«Uma avaria reportada é um ponto de partida. Obrigado — perguntas?»

[O "●" é o do slogan do IPVC: "o teu ● de partida". Dizer "ponto".]

Q&A — quem responde: Afonso = comunidade/inquérito · Henrique = produto/mockup · Flávio = técnica. Nunca deixar silêncio: se alguém hesitar, outro completa.
Perguntas preparadas no slide seguinte (anexo).`);
}

// ======================================================================
// 8 · ANEXO (só para perguntas)
// ======================================================================
pres.addSection({ title: 'Anexo (perguntas)' });
{
  const s = pres.addSlide({ masterName: 'IPVC_CONTEUDO', sectionTitle: 'Anexo (perguntas)' });
  s.addText([{ text: '■ ', options: { color: 'C00000' } }, { text: 'Anexo · Modelo de dados e API' }], { placeholder: 'title' });

  T(s, 'Primeira proposta — para responder a perguntas técnicas', { x: 0.5, y: 1.42, w: 9, h: 0.4, fontSize: 16, bold: true, valign: 'middle', objectName: 'Titulo' });

  const code = [
    '// coleção reportes',
    '{',
    '  titulo, descricao, foto,',
    '  local: { bloco, piso, sala },',
    '  categoria: "wifi" | "wc" | "projetor" | …,',
    '  estado: "pendente" | "em_analise"',
    '        | "resolvido",',
    '  autor: userId,',
    '  votos: [userId],     // 1 por pessoa',
    '  historico: [{ estado, por, data, nota }]',
    '}',
    '',
    '// coleção utilizadores',
    '{ nome, email, perfil: "membro" | "tecnico" }',
  ].join('\n');
  s.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 2.0, w: 4.75, h: 3.45, fill: { color: TINT }, line: { type: 'none' }, objectName: 'CaixaModelo' });
  T(s, code, { x: 0.68, y: 2.15, w: 4.5, h: 3.2, fontFace: 'Courier New', fontSize: 10.5, color: INK, objectName: 'Modelo' });

  const api = [
    ['GET', '/api/reportes?bloco=A&ordem=votos'],
    ['POST', '/api/reportes'],
    ['POST', '/api/reportes/:id/votos'],
    ['PATCH', '/api/reportes/:id/estado'],
    ['POST', '/api/auth/login'],
  ];
  T(s, 'API REST', { x: 5.5, y: 2.0, w: 4, h: 0.3, fontSize: 12, bold: true, objectName: 'ApiTit' });
  api.forEach(([m, p], i) => {
    T(s, [
      { text: m.padEnd(6, ' '), options: { bold: true, color: ACC } },
      { text: p, options: { color: INK } },
    ], { x: 5.5, y: 2.38 + i * 0.36, w: 4.1, h: 0.3, fontFace: 'Courier New', fontSize: 10.5, valign: 'middle', objectName: `Api${i}` });
  });
  T(s, 'PATCH do estado: só perfil técnico.', { x: 5.5, y: 4.2, w: 4, h: 0.26, fontSize: 10, color: MUTED, objectName: 'ApiNota' });
  T(s, 'Eventos Socket.IO', { x: 5.5, y: 4.7, w: 4, h: 0.3, fontSize: 12, bold: true, objectName: 'WsTit' });
  T(s, 'reporte:novo\nreporte:voto\nreporte:estado', { x: 5.5, y: 5.05, w: 4, h: 0.9, fontFace: 'Courier New', fontSize: 10.5, color: INK, objectName: 'Ws' });

  s.addNotes(
`ANEXO — NÃO APRESENTAR. Usar só se perguntarem.

PERGUNTAS PROVÁVEIS (resposta em 1–2 frases):

• "Isto não é só mandar um email aos serviços?" — Um email é privado e um‑para‑um: ninguém sabe que já foi reportado nem o que é mais urgente. Aqui o reporte é público, os duplicados viram votos e o estado é visível para todos.
• "E reportes duplicados?" — Ao reportar, a app procura avarias na mesma sala e categoria e sugere votar em vez de criar outro.
• "Upvotes não medem urgência (uma avaria de segurança com 3 votos)?" — Concordamos; por isso "urgência de segurança" está nas hipóteses a validar com os técnicos.
• "E se os serviços não usarem a app?" — Continua a servir de painel público da comunidade; é exatamente por isso que o próximo passo é falar com os serviços técnicos.
• "Trolls / fotos impróprias?" — Login obrigatório, um voto por pessoa, e o técnico pode fechar reportes. Fotografa‑se a avaria, nunca pessoas.
• "Porquê MongoDB?" — Um reporte é um documento com foto, local, votos e histórico; JSON de ponta a ponta; é também a base preferida da UC.
• "Para que serve o tempo real?" — Ver votos e estados a mudar sem recarregar; é o que faz as pessoas voltarem.
• "Isto já existe?" — Em cidades sim (apps de reporte municipal), o que mostra que o modelo funciona. O nosso foco é o campus: bloco/piso/sala e prioridade definida por quem usa as salas.
• "Como medem o sucesso?" — Nº de reportes, % resolvidos, tempo até "resolvido" e o teste com utilizadores reais na Fase 4.
• "Diferença para outros projetos parecidos (ex.: FixUNIPVC, Campus Voice)?" — Partimos de dados (n=19), priorização por votos e um fluxo de estados validado com técnicos.

RIGOR: não temos respostas de docentes; o inquérito não mediu tempo de resolução.`);
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  if (applyTheme) await applyTheme(OUT, THEME);
  else console.warn('AVISO: apply_theme.js não encontrado — cores de esquema ficam com a paleta Office.');
  console.log('wrote', OUT);
})();
