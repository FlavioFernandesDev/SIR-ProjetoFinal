# Utilização de inteligência artificial

O enunciado permite o uso de ferramentas de IA no desenvolvimento, desde que a equipa compreenda, valide e documente o que foi produzido. Este documento descreve como a IA foi usada no FixMyCampus.

## Ferramentas e finalidade

| Ferramenta | Onde foi usada | Finalidade |
|---|---|---|
| Assistentes de código com LLM (Claude Code e Codex/T3 Code) | Backend, frontend, testes e documentação | Scaffolding inicial, sugestões de implementação, geração de testes, revisão de código e apoio à redação técnica |
| OpenRouter (modelo `mistralai/mistral-5-nano`) | Funcionalidade da aplicação (backend) | Verificação automática de novos reportes: título, descrição, foto, categoria e localização; deteção de conteúdo impróprio |

## Como a equipa usou os assistentes

- As decisões de arquitetura, modelo de dados, estados, regras de votação e experiência de utilizador foram discutidas e escolhidas pela equipa (ver [`planeamento/decisoes.md`](planeamento/decisoes.md)).
- O código sugerido foi lido, integrado em branches por issue e validado com revisão de outro elemento, testes automatizados (`npm test`, `npm run test:unit`, `npm run test:e2e`), lint e build.
- Os resultados dos testes e do build foram confirmados antes dos merges; as mensagens de commit e os PRs registam a evolução.
- A equipa continua responsável por explicar e defender qualquer parte do código.

## IA como funcionalidade da aplicação

- Ao criar um reporte, o backend envia o texto (e a foto, se existir) a um modelo com visão através do OpenRouter.
- **Sem suspeitas:** o reporte passa a `Pendente` e fica público.
- **Com suspeitas:** fica `Em Revisão` com uma ou mais flags (`BAD_TITLE`, `BAD_DESCRIPTION`, `BAD_PHOTO`, `BAD_CATEGORY`, `BAD_LOCATION`, `INAPPROPRIATE`), visíveis apenas aos técnicos.
- **Falha, ausência de chave ou timeout (15 s):** fica `Em Revisão` sem flags e é um técnico que decide.
- A IA **nunca rejeita sozinha** um reporte; serve de triagem. A decisão final é sempre humana.

## Limitações e cuidados

- Os modelos podem produzir falsos positivos ou falsos negativos; por isso a aprovação/rejeição é sempre reversível por um técnico.
- A chave do OpenRouter fica apenas no backend; nenhum segredo é versionado.
- O texto dos reportes é enviado a um serviço externo (OpenRouter), pelo que não devem ser introduzidos dados pessoais no título nem na descrição.
