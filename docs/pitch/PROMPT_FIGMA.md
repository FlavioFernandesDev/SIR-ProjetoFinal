# Prompt para protótipo no Figma — FixMyCampus

**Objetivo:** mockup navegável para o pitch de 9 nov (mostrar no telemóvel, ~10s durante o slide 4).
**Onde usar:** Figma Make (gera protótipo interativo → usar a prompt completa) ou First Draft (gera ecrãs estáticos → usar a versão curta e depois pedir os ecrãs um a um).
**Os 3 ecrãs principais têm de coincidir com os wireframes do slide 4:** consultar (feed), reportar, acompanhar (detalhe).

---

## 🅐 Prompt completa — Figma Make (recomendado)

```
Cria um protótipo mobile-first navegável chamado FixMyCampus.

CONTEXTO
É uma PWA onde a comunidade académica reporta pequenas avarias do campus
(projetores sem HDMI, fugas nas casas de banho, Wi-Fi que falha, tomadas
partidas), dá upvote no que afeta mais gente para definir prioridade, e
acompanha cada pedido até ficar resolvido. Pensa "Waze das avarias do campus":
o fluxo tem de ser reportar em 30 segundos, de pé, no corredor.

ESTILO
- Frame mobile 390×844 (iPhone), light theme, fundo #F7F8FA
- Clean, amigável, moderno: grid de 8pt, cantos arredondados 12–16px, sombras suaves
- Cor primária: azul escuro #1F3B73
- Estados: Pendente = âmbar #F5A623 · Em Análise = azul #2D7DD2 · Resolvido = verde #2E9E5B
- Tipografia Inter; títulos de card 15px semibold; corpo 13px; números de votos bold
- TODOS os textos em português de Portugal — sem lorem ipsum, sem inglês

ECRÃS (4)

1. FEED (home)
- Top bar "FixMyCampus" + chips de filtro: Todos · Bloco A · Bloco B · Bloco C
- Chips de estado: Todos · Pendentes · Em análise · Resolvidos
- Lista de cards de avaria. Cada card: miniatura de foto (56px), título
  (ex.: "Projetor sem HDMI — Sala A.2.5"), meta "Bloco A · Piso 2 · há 3 dias",
  chip de categoria (Wi-Fi, Projetor, Tomada, Casa de banho, Ar condicionado,
  Porta, Outro), selo de estado, e controlo de upvote "▲ 23"
- 5 cards com estados variados (3 Pendente, 1 Em Análise com "▲ 41" — o mais
  votado em destaque no topo, 1 Resolvido)
- Botão flutuante "+" no canto inferior direito

2. NOVO REPORTE
- Header com seta de voltar e título "Novo reporte"
- Grande área de captura de foto (contorno tracejado, ícone de câmara +
  "Tirar foto da avaria")
- Seletores em fila: Bloco (A/B/C) · Piso (0–3) · Sala (input com exemplo "A.2.5")
- Chips de categoria (seleção única, uma ativa)
- Campo "Descrição curta" com 1 exemplo pré-escrito
- Botão primário "Submeter reporte" + texto de apoio por baixo:
  "Reportar é anónimo e demora 30 segundos"

3. DETALHE DO REPORTE
- Foto grande no topo, título, meta "Bloco A · Piso 2 · Sala A.2.5 · Anónimo · há 3 dias"
- Controlo de upvote grande "▲ 23"
- Timeline de estado com 3 passos: Pendente → Em Análise → Resolvido
  (passo atual destacado, com datas por passo)
- Descrição da avaria + 1 resposta dos "Serviços de manutenção":
  "Cabo HDMI encomendado — prevemos instalação esta semana"
- Barra inferior: "▲ Votar" e "✓ Acompanhar"

4. CONFIRMAÇÃO
- Ecrã simples: ilustração de visto verde, "Reporte enviado!",
  "Obrigado por melhorares o campus", card-resumo do que foi submetido
- Botões: "Ver no feed" (primário) e "Novo reporte" (secundário)

FLUXO DO PROTÓTIIPO (tornar clicável)
Feed → "+" → Novo reporte → "Submeter reporte" → Confirmação →
"Ver no feed" → Feed (com o novo card no topo) ; card do Feed → Detalhe → voltar ;
tap em "▲" incrementa o contador.

EVITAR
Dark theme, layout desktop, dashboards complexos, gradientes decorativos,
fotos de pessoas (só objetos/equipamentos), textos em inglês, lorem ipsum.
```

> ✅ Após gerar, confirmar: "Em Análise" com acento e maiúscula consistente nos 3 selos.

---

## 🅑 Versão curta — First Draft / rascunho rápido

```
FixMyCampus: mobile app (390×844, light, primary #1F3B73) para reportar avarias
num campus. Ecrãs: (1) feed de cards de avaria com foto, localização (bloco·piso·sala),
categoria, selo de estado (Pendente âmbar / Em Análise azul / Resolvido verde) e
upvote "▲ 23"; botão flutuante "+"; (2) formulário de reporte: foto, bloco/piso/sala,
chips de categoria, descrição, botão "Submeter reporte"; (3) detalhe da avaria com
timeline de estado Pendente → Em Análise → Resolvido e resposta dos serviços;
(4) confirmação "Reporte enviado!". Estilo clean e amigável, cantos arredondados,
labels em português de Portugal.
```

Se truncar, gerar ecrã a ecrã: "Now create screen 2 (Novo reporte) in the same style."

---

## Dicas de execução

1. **Figma Make** (menu *Actions/Make*): cola a prompt completa. Gera interativo → já dá para o pitch.
2. Gerou 4 ecrãs? Revisar: fotos são placeholders de **objetos** (trocar por fotos reais das avarias que forem recolher amanhã — mesmas do inquérito).
3. **Números coerentes com o deck**: o card destacado deve ser "Projetor sem HDMI — Sala A.2.5 · ▲ 41" em todos os ecrãs onde aparece.
4. Modo **Present → full screen no telemóvel** para o pitch; gravar **um vídeo do fluxo de 20s** como backup offline (plano B se a rede falhar — a sala é a A.2.1 e o campus tem Wi-Fi… irregular, ironia que pode até entrar no pitch 😄).
5. Os 3 primeiros ecrãs têm de ser reconhecíveis como os wireframes do slide 4 (mesmas ordem e nomes) — coerência deck↔demo.

## Após gerar — checklist rápido

- [ ] 4 ecrãs, frame 390×844
- [ ] Selo "Em Análise" com acento e cor azul em todos os cards
- [ ] Upvote incrementa no protótipo clicável
- [ ] Fluxo completo submete e volta ao feed
- [ ] Zero inglês / lorem ipsum
- [ ] Fotos placeholder de objetos (nenhuma com pessoas)
- [ ] Exportar: 1 screenshot por ecrã para o slide 4 (substituir wireframe OU manter wireframe no slide e demo no telemóvel — melhor)
