# Pitch Fase 1: análise e deck v3 (G07 · FixMyCampus)

**Ficheiros:** `FixMyCampus-Pitch-G07-v3.pptx` (para apresentar), `FixMyCampus-Pitch-G07-v3.pdf` (cópia de segurança offline), `v3-fonte/` (código que gera o deck e os mockups).
**Apresentação:** 2.ª feira, 9 nov 2026, sala A.2.1, **14h16–14h22** (último grupo do Bloco 1). Formato: 1 min de setup, 3 min de pitch e 2 min de perguntas.

---

## 1. O que há para fazer na Fase 1

O enunciado (secção 8, Fase 1) pede que o pitch mostre:

| Pedido do enunciado | Onde está no v3 |
|---|---|
| Problema, necessidade ou oportunidade | Slide 2 |
| Contexto local/académico | Slide 2 (inquérito no campus) |
| Stakeholders já identificados/contactados | Slide 5 (19 pessoas, com o estado de cada grupo) |
| Evidências iniciais | Slide 2 (n = 19, com fonte) |
| Público-alvo e cenários de utilização | Slides 3 e 4 |
| Funcionalidades essenciais | Slides 3 e 6 (núcleo) |
| Dimensão colaborativa | Slide 3 ("um duplicado é um voto") |
| Protótipo inicial | Slide 4 (3 ecrãs mobile) |
| Primeira proposta de modelo de informação e tecnologias | Slide 6, mais o anexo (slide 8) |

As orientações do docente insistem em cinco pontos, e o v3 responde a cada um:

- **Mensagem simples e visual:** um número ou uma frase dominante por slide.
- **Problema sustentado com evidência:** dados reais do inquérito, com a fonte citada.
- **Stakeholders concretos e a forma de os envolver:** uma matriz stakeholder × fase.
- **Separar a proposta atual das hipóteses:** caixas "Núcleo" e "Hipóteses".
- **Justificar a tecnologia pelo problema:** cada tecnologia aparece ligada a uma necessidade.

## 2. Como vamos ser avaliados

Avaliam-nos 6 colegas e o docente. Os 6 critérios têm o mesmo peso, numa escala de 1 a 5. Um mockup pode chegar à nota máxima.

| Critério | O que leva à nota 5 | No v3 |
|---|---|---|
| Problema e relevância | Problema concreto, com evidência | 89% · 95% · 58%, com fonte e n |
| Solução proposta | Uma ideia clara, com valor acrescentado | Uma frase e 3 passos, mais "um duplicado é um voto" |
| Stakeholders e utilizadores | Pessoas concretas e forma de envolvimento | Matriz com estado por fase. Os 0 docentes são assumidos |
| Protótipo | Mostra como funciona | 3 ecrãs mobile que formam um fluxo, com deteção de duplicados |
| Tecnologias e viabilidade | Escolhas justificadas e um âmbito realista | Tabela necessidade → tecnologia, mais núcleo vs hipóteses |
| Comunicação e discussão | Clareza, tempo e respostas | Guião cronometrado (2:51), passagens entre oradores e anexo para perguntas |

**Avaliadores do G07:** Lucas Israel (G04), Radek Chudej (G06), Pedro Araújo (G09), Mafalda Rodrigues (G10), Hugo Marques (G11) e Manuel Ferreira (G14).

**Concorrência direta:** **G16 · FixUNIPVC** (14h52) parece ter a mesma ideia, e o **G24 · Campus Voice** é próximo. A nossa diferença está nos dados, na priorização por votos e no fluxo de estados. Há uma resposta pronta nas notas do anexo.

## 3. Análise dos PPT anteriores

**v1 (Afonso):** o conteúdo é forte, com inquérito real e honestidade sobre os dados. O formato é fraco:
- Bullets densos a 18 pt, que parecem relatório e não pitch.
- O protótipo é um ecrã **desktop**, o que contradiz a proposta PWA/mobile-first.
- "Degree IN Informatics engineering" mistura PT e EN.
- Ficou uma instrução de template esquecida nas notas.
- O slide final é só o logótipo.

**v2 (correções sobre a v1):** melhorou o texto (herói 89%, papéis, timings), mas tem defeitos visuais:
- **Slide 6:** o texto azul-escuro está **sobreposto** ao slogan "o teu ● de partida", que já vem na imagem de fundo. É ilegível no projetor.
- **Padrão IPVC esticado:** uma imagem 16:9 foi metida num slide 4:3, por isso os pontos aparecem ovais e os glifos achatados (também acontece na v1).
- O texto está todo centrado.
- O slide 5 junta stakeholders e tecnologias, ou seja, dois critérios da rúbrica num só slide. Fica o mais fraco dos dois.
- O protótipo continua desktop.

## 4. O que muda no v3

- **Template IPVC respeitado:**
  - Formato 4:3.
  - Cabeçalho "SISTEMAS DE INFORMAÇÃO EM REDE – PROJETO G07 – FIXMYCAMPUS".
  - Título "■ N. Secção".
  - Logótipo IPVC, faixa de glifos da marca e rodapé com o logótipo ESTG.
  - Capa e fecho a preto com o padrão.
  - O cabeçalho e o rodapé passaram para um *layout* (slide master), e os títulos são *placeholders*. Editar no PowerPoint não desalinha nada.
- **Distorções corrigidas:** o padrão escuro aparece na proporção certa. A faixa de glifos foi redesenhada em vetor com as cores exatas da marca, amostradas do template: verde `009877`, amarelo `F3AB00`, azul `004899`, vermelho `E41917`, rosa `E0AEB3` e cinza `888585`.
- **Motivo próprio, tirado da marca:** os glifos ponto + traço do IPVC funcionam como **estados**. A linha em ziguezague (vermelho) é a avaria reportada, a onda quadrada (amarelo) é o voto e a linha direita (verde) é o "resolvido". No slide 2, os pontos da marca servem de gráfico: 18 pessoas, 16 não reportaram. O fecho brinca com o slogan do IPVC: **"uma avaria reportada é um ● de partida"**.
- **Protótipo mobile a sério:**
  - **Feed:** avarias ordenadas por votos.
  - **Reportar:** a app avisa "Já existe nesta sala — votar nesse em vez de duplicar", o que mostra a dimensão colaborativa sem ser preciso explicá-la.
  - **Detalhe:** linha temporal de estado e resposta dos serviços.
  - O botão de voto diz **"Também me afeta"**, não "upvote".
- **Um slide por critério:** os stakeholders e as tecnologias passaram a ter um slide cada.
- **Honestidade visível:** "Docentes · 0 respostas (ainda)", "dados fictícios" e "o inquérito não mediu tempos de resolução" na fonte. Parece pouco, mas é isto que separa um trabalho real de um trabalho que parece gerado.
- **Anexo (slide 8):** modelo de dados, endpoints REST e eventos Socket.IO, só para usar nas perguntas. As notas desse slide têm 10 respostas preparadas.
- **Notas de orador:** guião completo com tempos, passagens entre oradores e avisos de rigor.

## 5. Guião (resumo; o texto integral está nas notas de cada slide)

| Slide | Orador | Tempo | Mensagem |
|---|---|---|---|
| 1 · Capa | Afonso | 0:00–0:18 | **Hook: mãos ao ar** ("quem já teve uma aula com projetor/Wi‑Fi avariado? e quem reportou?") → a sala confirma o 89% ao vivo; plano B nas notas |
| 2 · Problema | Afonso | 0:18–0:50 | 16 de 18 viram e não reportaram; ninguém sabe a quem reportar |
| 3 · Solução | Henrique | 0:50–1:20 | Reportar → votar → acompanhar; um duplicado é um voto |
| 4 · Protótipo | Henrique | 1:20–1:55 | O fluxo nos 3 ecrãs; mockup com dados fictícios |
| 5 · Stakeholders | Flávio | 1:55–2:20 | 19 ouvidos; próximo passo: os serviços técnicos |
| 6 · Tecnologias | Flávio | 2:20–2:45 | Cada tecnologia com o seu porquê; núcleo vs hipóteses |
| 7 · Fecho | Flávio | 2:45–2:52 | "Uma avaria reportada é um ponto de partida. Perguntas?" |
| 8 · Anexo | — | só nas perguntas | Modelo de dados e API |

O guião tem cerca de 430 palavras, o que dá **cerca de 2:51** a ritmo normal e deixa uma pequena folga dentro dos 3 min. Ensaiar com cronómetro.

## 6. Antes de segunda-feira

- [ ] **Afonso:** submeter no Workshop do Moodle, no máximo até domingo.
- [ ] Abrir o `.pptx` no PowerPoint do portátil que vai ser usado e confirmar as fontes (Arial) e o alinhamento.
- [ ] Se o inquérito tiver mais respostas até domingo, atualizar os números nos slides 2, 3 e 5 (estão em `v3-fonte/build.js`) e nas notas.
- [ ] Se possível, conseguir pelo menos 1 resposta de um docente e trocar "0 respostas (ainda)".
- [ ] Ensaio cronometrado ×3, mais um treino das perguntas com as notas do slide 8.
- [ ] Levar o PDF numa pen, no telemóvel e por email.
- [ ] Flávio modera o Bloco 1: combinar a passagem da moderação no início da sessão.

## 7. Regenerar o deck

```bash
cd docs/pitch/v3-fonte
npm install
node glyphs.js     # glifos da marca → assets/
node shots.js      # mockups (precisa de Chromium do Playwright) → assets/phone-*.png
APPLY_THEME=/caminho/apply_theme.js node build.js ../FixMyCampus-Pitch-G07-v3.pptx
```

Os textos dos ecrãs estão em `mockup.html`; os textos dos slides e as notas estão em `build.js`.
