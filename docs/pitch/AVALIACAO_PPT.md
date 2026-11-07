# Avaliação do PPT do pitch (versão do Afonso) — G07 FixMyCampus

**Ficheiro avaliado:** `FixMyCampus-Pitch-G07-v1.pptx` (6 slides) · Avaliado 07/11/2026 contra a rúbrica oficial (6 critérios × escala 1–5) e as "Orientações para o Pitch" do docente.

**Verídio global: 7,5/10 — base muito forte. Com os fixes abaixo chega a ~9.** O deck já faz o que 90% dos grupos não faz: tem dados reais (n=19), estrutura certa e notas de orador com timing.

---

## Scorecard por critério da rúbrica

| # | Critério | Nota atual | Porquê | O que falta p/ 5 |
|---|---|---|---|---|
| 1 | Problema e relevância | **4,5** | Inquérito real com números fortes e fonte citada; conclusão clara | Hero number gigante (89% não reportou) — os 5 estatísticos em bullets escondem o punch |
| 2 | Solução proposta | **4** | Loop de 3 passos claro + validação (74% usariam) + dimensão colaborativa explícita | A frase-manifesto da solução deve ser a maior do slide; detalhe vai p/ notas |
| 3 | Stakeholders e utilizadores | **3,5** | 3 grupos corretos; técnicos já contactados (3 respostas ao inquérito!) | Quantificar o envolvimento no slide ("já inquirimos 16 estudantes + 3 técnicos") e nomear o próximo passo concreto (delegados, serviços) |
| 4 | Protótipo/representação | **4** | 3 wireframes a cobrir o fluxo todo + aviso de dados fictícios (honestidade) | Ver legibilidade ao fundo da sala (ver checklist); ideal: frames de telemóvel e setas de fluxo |
| 5 | Tecnologias e viabilidade | **4** | Stack 100% alinhada com os requisitos obrigatórios (REST, Mongo, Socket.IO, auth) | Um "porquê" de 4 palavras por tecnologia; acrescentar **PWA mobile-first** (liga à história "reporta-se no corredor") e linha Core vs Hipóteses |
| 6 | Comunicação e discussão | **3,5** | Notas com timings + Q&A antecipada — excelente base | ⚠️ Tempos somam **exatamente 180s** (zero folga); sem papéis de orador; nota de template esquecida no S4; fecho não convida a perguntas |

---

## O que está muito bom (não mexer)

- ✅ **Inquérito feito com n=19 e fonte citada no slide** — é o vosso diferenciais #1, quase ninguém terá isto
- ✅ Estrutura segue exatamente a sugerida nas orientações (Problema → Solução → Protótipo → Stakeholders → Tecnologias)
- ✅ Nota de honestidade interna ("não afirmar prazos em meses — a pergunta 6 não teve respostas") — rigor que impressiona na Q&A
- ✅ Validação da solução com dados do mesmo inquérito (74% usariam; foto 89%)
- ✅ 3 técnicos/auxiliares já responderam → stakeholders não são teóricos
- ✅ Nome do docente confirmado no Moodle: **Pedro Miguel Moreira** ✔ (usar nome completo no slide)

## Fixes priorizados

### P0 — obrigatório
1. **Tempo**: notas = 15+40+45+45+35 = 3:00 exactos. Alvo de fala: **2:45** (S2→35s, S3→40s, S4→30s)
2. **Nota de template esquecida** no S4: *"Se tiverem um mockup navegável (Figma, etc.), mostrar aqui"* — remover (parece instrução de IA/template)
3. **Slide 6 é só o logótipo IPVC + www.ipvc.pt**: falta o fecho. Acrescentar a frase-visão em corpo grande + "Obrigado — Perguntas?"

### P1 — impacto direto na rúbrica
4. **Des-densificar S2/S3/S5**: 1 número-herói (96pt) + ≤3 bullets de ≤6 palavras; o resto vive nas notas. Orientação oficial: *"mensagem simples, focada e visual"*
5. **Acrescentar linha "Core (Fase 2) vs Hipóteses"** no S5 — pedido explícito nas orientações ("distinguir claramente a proposta atual das funcionalidades que ainda são hipóteses"); já existe em notas ("ideias ainda por validar"), é passar para o slide
6. **Papéis dos oradores** nas notas: Afonso S1–S2 (0:00–0:50), Henrique S3–S4 (0:50–2:00), Flávio S5–S6 (2:00–2:50)
7. **Stakeholders com números**: "já inquirimos 16 estudantes e 3 técnicos/auxiliares; próximos: delegados de turma (requisitos) e serviços de manutenção (F2)"

### P2 — polimento
8. Retângulo de rodapé "Degree IN Informatics engineering" (inglês misto) → "Licenciatura em Engenharia Informática"
9. Remover "@" antes dos nomes no rodapé (lê-se como handle)
10. Stack: acrescentar "PWA mobile-first — reporta-se no corredor" (e liga ao requisito de deployment)
11. Empurrar o inquérito de n=19 → 30+ até domingo (partilhar no grupo de ano); atualizar números se mudarem
12. Slide 1: "Professor Pedro Moreira" → "Prof. Pedro Miguel Moreira" (nome completo)

### Checklist manual dos wireframes (não avaliável por texto)
- [ ] Legível da última fila? (imprimir/ver a 3 m do ecrã)
- [ ] Os 3 ecrãs mostram o FLUXO (setas/ordem), não ecrãs soltos?
- [ ] Frames de telemóvel (reforça "reporta-se no corredor")?
- [ ] Estados (Pendente/Em Análise/Resolvido) visíveis no wireframe do feed?

---

## Versão 2 (implementada)

`FixMyCampus-Pitch-G07-v2.pptx` — mesmos template e imagens da v1, com todos os fixes P0/P1/P2 aplicados via script (texto dos slides, notas reescritas com papéis e timings, fecho novo). **Ainda é preciso:** abrir, confirmar que o layout não desalinhou, e rever o checklist dos wireframes.

### Timing da v2 (fala total 2:50)

| Slide | Orador | Tempo | Duração |
|---|---|---|---|
| 1 — Título | Afonso | 0:00–0:15 | 15s |
| 2 — Problema | Afonso | 0:15–0:50 | 35s |
| 3 — Solução | Henrique | 0:50–1:30 | 40s |
| 4 — Protótipo | Henrique | 1:30–2:00 | 30s |
| 5 — Stakeholders + Tech | Flávio | 2:00–2:40 | 40s |
| 6 — Fecho | Flávio | 2:40–2:50 | 10s |
