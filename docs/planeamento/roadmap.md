# Planeamento e estado das fases

Projeto final de SIR 2026/27 — grupo G07 (FixMyCampus). Datas conforme o enunciado, o Moodle e o histórico do repositório.

## Fases do enunciado

| Fase | Período | Entregas | Estado |
|---|---|---|---|
| **0 — Formação do grupo e tema** | 26 out – 3 nov | Escolha do grupo PFSIR_G07; submissão do tema a 29 out | ✅ Concluída |
| **1 — Pitch e avaliação entre pares** | até 9 nov | Inquérito inicial (19 respostas), proposta, mockup e pitch em A.2.1 | ✅ Concluída |
| **2 — Desenvolvimento** | 10 nov – 25 dez | Arquitetura, API REST, autenticação, reportes, votos, fotos, estados, frontend, tempo real, IA, deploy e documentação | ✅ Concluída |
| **3 — Protótipo funcional e avaliação por pares** | dez – jan | URL pública, credenciais de teste, guia de teste, limitações, formulário de feedback | 🟡 Protótipo e guia prontos; falta recolher feedback dos pares |
| **4 — Validação com utilizadores e pitch final** | jan | Testes com utilizadores reais, melhorias, pitch final | 🔴 Por realizar |

## Sprints da Fase 2

| Sprint | Datas | Objetivo | Principais entregas |
|---|---|---|---|
| **Sprint 1** | 7 – 13 dez | Base técnica e núcleo da API | Estrutura do repositório, servidor Express + MongoDB, autenticação JWT, API de reportes + Swagger, upload de fotos (Cloudinary), CORS, deploy, decisões registadas |
| **Sprint 2** | 14 – 20 dez | Participação da comunidade e interface | Votos «Também me afeta», mudança de estados com histórico, deteção de duplicados, dados de demonstração, base do frontend (tema, avarias, notificações, login) |
| **Sprint 3** | 21 – 27 dez | Protótipo completo e entrega | Ecrãs completos (ver, reportar, detalhe, perfil, definições, técnico), notificações em tempo real, verificação com IA, gestão do campus, Docker, documentação, CI e release 1.0.0 |

## Marcos

| Data | Marco |
|---|---|
| 29 out 2026 | Tema do projeto submetido no Moodle |
| 9 nov 2026 | Pitch da Fase 1 (deck v3 e mockup) |
| 30 nov 2026 | Backlog da Fase 2 criado (issues #1–#12, milestones dos sprints) |
| 9 dez 2026 | Núcleo da API em `dev` (autenticação, reportes, fotos, CORS, deploy) |
| 14 dez 2026 | Votos, estados e deteção de duplicados integrados |
| 23 dez 2026 | Interface completa e funcionalidades de apoio integradas |
| 25 dez 2026 | Docker Compose, correções finais, documentação e merge em `master` |
| 26 dez 2026 | Release 1.0.0 e limpeza final do GitHub |

## Riscos e trabalho futuro

- **Validação com utilizadores reais (Fase 4):** planear sessões com estudantes, docentes e serviços técnicos e registar evidências em [`docs/evidencias/`](../evidencias/README.md).
- **Feedback da avaliação por pares (Fase 3):** usar o [guia de testes](../avaliacao/guia-testes.md) e o [formulário de feedback](../avaliacao/formulario-feedback.md).
- **Evoluções opcionais:** autenticação OAuth (Google/GitHub), planta interativa da escola e envio de emails de notificação.
- **Operação:** monitorizar o uso do plano gratuito do Render/Cloudinary/OpenRouter e renovar credenciais antigas que tenham circulado em desenvolvimento.
