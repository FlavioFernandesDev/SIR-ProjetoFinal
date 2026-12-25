# FixMyCampus — Projeto Final de SIR

**UC:** Sistemas de Informação em Rede (SIR) · ESTG · IPVC · 2026/27
**Grupo:** `PFSIR_G07`

| Elemento | Nº Aluno | Observações |
|---|---|---|
| Afonso Barbosa | 33157 | Representante do grupo (faz a submissão no Workshop) |
| Henrique Siano Fernandes | 33393 | |
| Flávio Fernandes | 33215 | Moderador do Bloco 1 do Pitch (13h40–14h22) |

## A ideia (submetida a 29/10/2026)

**FixMyCampus** — Painel de reporte geolocalizado de avarias do campus.

- **Problema:** Pequenas avarias na faculdade (ar condicionado avariado, autoclismos com fuga, projetores sem cabo HDMI) demoram meses a ser resolvidas porque ninguém sabe onde reportar ou qual a prioridade.
- **Solução:** Painel de reporte geolocalizado por piso/bloco onde os estudantes submetem o problema com foto e outros utilizadores fazem **upvote** para dar prioridade visual ao que afeta mais gente. Inclui estado do pedido (**Em Revisão → Pendente → Em Curso → Resolvido**; uma IA aprova os reportes sem suspeitas e assinala os outros para um técnico aprovar ou rejeitar).
- **Stakeholders:** Alunos, professores, técnicos, auxiliares e restantes membros da comunidade académica.

> Submissão original na atividade "Indicação de Tema de Projeto" (Moodle), último registo 29/10/2026 21:54.

---

## Estado atual (8 dez 2026)

| O quê | Quando | Estado |
|---|---|---|
| **Pitch Fase 1** — sala A.2.1 | 9 nov 2026, G07 às **14h16–14h22** | **Realizado** (deck v3) |
| Submissão do grupo no Workshop "SIR — Projeto Final — Pitch Fase 1" | 3 nov 2026, 17:00 | **Submetida** pelo Afonso (representante): "G07 — FixMyCampus" |
| Avaliação interpares (2 pitches por aluno, no Workshop) | após os pitches | Flávio e Afonso: **2/2 feitas** (Henrique: não confirmado) |
| Fase 2 — desenvolvimento | — | Sem materiais publicados no Moodle |

> Estado detalhado do Moodle (secções, anúncios, notas, workshop): [`docs/moodle/CONTEXTO_MOODLE.md`](docs/moodle/CONTEXTO_MOODLE.md).

### Avaliação interpares atribuída (Fase 1)

| Aluno | Avaliar | Avaliar |
|---|---|---|
| **Flávio** | G06 · 13h46–13h52 · *UNIPVC Share — Partilha de Materiais Académicos* | G11 · 14h04–14h10 · *VianaUnbound* |
| Afonso | G04 · 13h40–13h46 · *Info Center* | G10 · 13h58–14h04 · *StudyBuddy* |
| Henrique | G09 · 13h52–13h58 · *Unihub* | G14 · 14h40–14h46 · *Campus Help* |

**6 critérios, escala 1–5** (1 Insuficiente · 3 Adequado · 5 Muito bem fundamentado): Problema e relevância · Solução proposta · Stakeholders e utilizadores · Protótipo/representação da ideia · Tecnologias e viabilidade · Comunicação e discussão. Requer ainda **ponto forte + aspeto a melhorar + sugestão concreta**. *(Mockups/esboços podem atingir o nível máximo nesta fase.)*

---

## Requisitos obrigatórios do projeto

### Técnicos
- [ ] API **RESTful**
- [ ] Base de dados (**preferencialmente MongoDB**)
- [ ] Backend em **Node.js/Express** (ou equivalente)
- [ ] Frontend com ou sem framework
- [ ] **Autenticação** e gestão de utilizadores
- [ ] Pelo menos uma componente **tempo real** (ex.: WebSockets/Socket.IO)
- [ ] **Deployment** num serviço adequado
- [ ] **Git/GitHub Classroom** (branches + Pull Requests por feature)
- [ ] **Documentação** no repositório

### Ligação à comunidade
- Stakeholders/utilizadores **reais** identificados desde o início
- Envolvimento durante o projeto (requisitos, discussão, protótipos)
- **Teste final com utilizadores reais** exteriores ao grupo
- Evidências documentadas (notas, inquéritos, fotos, registos) + análise crítica do feedback

### Utilização de IA
Permitida como apoio, desde que **transparente, crítica e documentada** (ferramentas + finalidades). O grupo responde pelas decisões e pelo código.

### Pode ser uma mobile app?
Não nativa. O enunciado exige uma **aplicação web funcional** (secção 1) e, na Fase 3, **acessível por URL e sem instalação pelo avaliador**. A abordagem certa é uma **web app mobile-first / PWA**: `manifest.json` + service worker (instalável no ecrã principal), câmara via `getUserMedia`/`<input capture>`, geolocalização via Geolocation API (ou seleção manual de bloco/piso). Ideal para o caso de uso do FixMyCampus ("vejo a avaria → foto → reporto").

---

## Fases do projeto

| Fase | Foco | Resultado | Avaliação |
|---|---|---|---|
| **1 — Pitch inicial** | Ideia + problema + stakeholders + protótipo | Pitch 9 nov | Docente + turma |
| **2 — Desenvolvimento** | Implementação incremental (backend → frontend → auth → colaborativo → tempo real) | Versão estável | Acompanhamento formativo |
| **3 — Protótipo funcional** | App utilizável por URL, sem instalação, com guia de teste e credenciais | Avaliação por pares + docente | Pares avaliam produto e UX |
| **4 — Validação + Pitch final** | Teste com utilizadores + evidências + versão final | Problema → comunidade → solução → demo → evidências → feedback → reflexão | Apresentação final |

**Ciclo global:** problema real → stakeholders → ideia/protótipo → desenvolvimento → avaliação por pares → teste com utilizadores → feedback → melhoria.

---

## Pitch Fase 1 — deck final

**Apresentar:** [`docs/pitch/FixMyCampus-Pitch-G07-v3.pptx`](docs/pitch/FixMyCampus-Pitch-G07-v3.pptx) (backup em PDF ao lado). Análise dos critérios, das versões anteriores e o guião cronometrado em [`docs/pitch/ANALISE_E_DECK_V3.md`](docs/pitch/ANALISE_E_DECK_V3.md). Notas de orador com texto integral, tempos e respostas a perguntas estão dentro do `.pptx`.

## Estrutura do pitch (Fase 1)

**Formato:** 6 min/grupo = 1 min setup + 3 min pitch + 2 min questões. 3–5 slides chegam.

1. **Problema** — que necessidade? quem é afetado? porquê relevante?
2. **Solução** — a ideia e o valor acrescentado
3. **Stakeholders e utilizadores** — quem usa/é impactado; como serão envolvidos
4. **Protótipo** — esboço, wireframe, mockup ou fluxo das funcionalidades principais
5. **Tecnologias** — quais e porquê

Sugestões: mensagem simples, focada e visual; sustentar o problema com observações/evidências; distinguir proposta atual de funcionalidades-hipótese; justificar opções tecnológicas.

---

## Como correr localmente

Precisas de Node.js (versão LTS recente) e de um URI do MongoDB Atlas (pede-o ao grupo; nunca vai para o repositório).

**Backend** (API em `http://localhost:3000`):

```bash
cd backend
npm install
cp .env.example .env     # preencher MONGODB_URI e JWT_SECRET
npm run dev
```

Confirmar que está a funcionar: `curl http://localhost:3000/api/health` deve devolver `"estado":"ok"`.
As rotas e a forma de criar o primeiro técnico estão em [`backend/README.md`](backend/README.md).

**Frontend** (Ionic/Angular, em `http://localhost:4200`), quando a pasta `frontend/` estiver no branch:

```bash
cd frontend
npm install
npm start
```

**Tudo com Docker** (frontend e backend, sem instalar o Node.js), na raiz do projeto e com o `backend/.env` preenchido:

```bash
docker compose up
```

A aplicação fica em `http://localhost:4200` e a API em `http://localhost:3000`. As alterações ao código aparecem sem reiniciar. O primeiro arranque demora mais, porque instala as dependências. Para parar: `docker compose down`.
Se as portas estiverem ocupadas, muda-as com as variáveis `FRONTEND_PORT` e `BACKEND_PORT`. Ao mudar a do backend, muda também o `apiUrl` em `frontend/src/environments/environment.ts`.

**Testes do backend:** `cd backend && npm test` (usam uma base de dados em memória, não tocam no Atlas).

## Como trabalhamos (Git)

- Uma branch por issue (`feature/<número>-<nome>`), com `Closes #<número>` na descrição do Pull Request.
- Os Pull Requests vão para `dev`; no fim de cada sprint passa-se `dev` para `master`.

## Decisões da Fase 2

Ferramentas escolhidas para o desenvolvimento (issue #1):

- **Frontend:** Ionic + Angular, com Capacitor. O projeto foi criado com o template do Ionic.
- **Fotos:** Cloudinary (plano gratuito), porque o disco do Render se apaga a cada deploy.
- **Testes da API:** automatizados com `node --test` e supertest, sobre uma base de dados em memória (`cd backend && npm test`). Para testar à mão, importa-se `http://localhost:3000/api-docs.json` para o Postman.
- **Regras dos PR:** cada um faz merge do próprio PR quando os testes passam e ele já não depende de outro PR aberto. Se o PR mexer em código que os outros usam (modelos, middleware de autenticação, `app.js`), pede-se pelo menos uma review antes, para ninguém ser apanhado de surpresa.
- **ESLint + Prettier:** o frontend mantém os que vêm com o template do Ionic; o backend fica sem linter por agora.

Já tinham ficado decididas no pitch: Node.js + Express, API REST, MongoDB Atlas, JWT com perfis membro/técnico, Socket.IO e deploy no Render.

## Deploy

O backend está no Render e é criado a partir do [`render.yaml`](render.yaml) na raiz do repositório.

1. Ter conta no Render e no Cloudinary (as duas têm plano gratuito).
2. No Render, **New → Blueprint**, ligar o repositório e escolher o branch `dev`.
3. Quando pedir os valores, preencher o `MONGODB_URI` (pedir ao grupo) e as três chaves do Cloudinary (`cloudinary.com` → Dashboard → API Keys). O `JWT_SECRET` é gerado pelo Render.
4. Confirmar a criação. A API fica num endereço `onrender.com`, e `GET /api/health` tem de devolver `"estado":"ok"`.

Depois disso, cada push para `dev` que mude a pasta `backend/` faz um deploy automático. No plano gratuito o serviço adormece ao fim de 15 minutos sem pedidos e demora cerca de um minuto a acordar.

Nenhuma palavra-passe vai para o repositório: os valores pedidos no passo 3 ficam só no dashboard do Render.

## Estrutura deste repositório

```
.
├── README.md              ← este ficheiro
├── .env                   ← credenciais Moodle (NÃO commitado; modelo em .env.example)
├── backend/               ← stub Node.js/Express (a desenvolver na Fase 2)
├── frontend/              ← app Ionic/Angular (template base)
├── scripts/
│   ├── moodle_sync.py     ← lê o estado da UC no Moodle (usa o .env)
│   └── requirements.txt   ← requests + lxml para o script
└── docs/
    ├── moodle/            ← PDFs + texto extraído da UC (fonte: elearning.ipvc.pt)
    │   ├── SIR_2026_27_Enunciado_Geral_e_Fases.pdf   ← ENUNCIADO OFICIAL
    │   ├── Orientacoes_para_o_Pitch_9.11.pdf
    │   ├── Escalonamento_Apresentacoes_Pitch1_9nov.pdf
    │   ├── Avaliacao_interpares_Instrucoes_e_escala.pdf
    │   ├── Avaliacao_folha_registo_papel.pdf
    │   └── CONTEXTO_MOODLE.md ← estado do curso, anúncios, workshop, notas
    ├── info_geral/        ← materiais de apoio da UC
    │   ├── REST_API.pdf   ← guia Node/Express/MongoDB/JSON-Server/Swagger
    │   ├── AP_GIT_sopadenabo.pdf ← exercícios git/GitHub
    │   ├── template_repo.zip ← template com estrutura frontend/backend/mock-data/tests
    │   └── BD.json
    ├── aulas/html-css/    ← slides e atividade de CSS
    └── pitch/             ← deck v3, análise, guião e fontes do pitch
```

**Fonte:** Moodle@UNIPVC 2026/27 → curso `id=3506` (SIR). Recolhido em 07/11/2026; estado revisto em 06/12/2026.

## Acesso ao Moodle (para recolher mais contexto)

As credenciais ficam em `.env` na raiz (não versionado; modelo em `.env.example`):

```bash
cp .env.example .env      # preencher MOODLE_USER / MOODLE_PASS
python3 -m pip install -r scripts/requirements.txt
python3 scripts/moodle_sync.py            # resumo do estado da UC
python3 scripts/moodle_sync.py --json     # + docs/moodle/moodle_estado.json
```

O script autentica-se em `elearning.ipvc.pt/ipvc2026`, lê o curso `3506` e
resume secções, atividades, datas, anúncios, workshop, trabalhos e notas.

## Estado

- [x] Grupo constituído (PFSIR_G07)
- [x] Tema submetido ("Indicação de Tema de Projeto", 29/10)
- [x] Pitch Fase 1 + mockup (9/11, deck v3)
- [x] Submissão do grupo no Workshop Pitch Fase 1 (feita pelo Afonso, representante, a 3/11)
- [x] Avaliação interpares do Flávio (2/2)
- [ ] Fase 2 — desenvolvimento incremental (sem materiais publicados no Moodle)
- [ ] Fase 3 — protótipo funcional + avaliação por pares
- [ ] Fase 4 — teste com utilizadores + pitch final
