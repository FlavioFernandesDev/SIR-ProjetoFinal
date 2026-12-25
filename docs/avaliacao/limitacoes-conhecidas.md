# Limitações conhecidas e trabalho futuro

Estado do protótipo 1.0.0 (dezembro de 2026).

## Limitações funcionais

- **Autenticação apenas com email e palavra-passe.** Não há OAuth (Google/GitHub), recuperação de palavra-passe nem verificação de email.
- **Contas de demonstração partilhadas.** Alterações de perfil/palavra-passe feitas nessas contas afetam todos os avaliadores.
- **Tempo real apenas para notificações.** A lista de avarias e os votos não se atualizam automaticamente entre dispositivos; é preciso recarregar.
- **Sem envio de emails.** As notificações ficam na aplicação e chegam por Socket.IO a quem estiver ligado.
- **Sem planta da escola.** A localização é indicada por bloco, piso e sala (texto livre com sugestões).
- **Gestão de utilizadores limitada.** Um técnico pode alterar perfis, mas não existe painel completo de administração.
- **Idiomas:** português, inglês e francês; alguns textos de conteúdo criados por utilizadores não são traduzidos.
- **PWA:** instalável e responsiva, mas sem funcionamento offline completo.

## Limitações técnicas

- **Verificação com IA dependente de um serviço externo** (OpenRouter). Sem chave, erro ou mais de 15 segundos, o reporte fica `Em Revisão` e é um técnico que decide. A IA pode falhar (falsos positivos/negativos) e nunca rejeita sozinha.
- **Fotos dependem do Cloudinary.** Sem credenciais, os pedidos com foto respondem 503; os pedidos sem foto continuam a funcionar.
- **Plano gratuito do alojamento** (Render/Cloudinary/OpenRouter) pode ter cold starts ou limites de utilização.
- **Testes E2E reduzidos.** A cobertura unitária e de API é boa, mas os percursos completos no browser ainda têm poucos testes automatizados.
- **Acessibilidade** não foi auditada formalmente (contraste, leitores de ecrã, navegação por teclado).
- **Dados de demonstração** (`npm run seed`) não devem ser usados em produção; o script recusa correr com `NODE_ENV=production`.

## Trabalho futuro

1. Recolher e incorporar feedback da avaliação por pares e de testes com utilizadores reais.
2. OAuth e recuperação de palavra-passe.
3. Atualizações em tempo real da lista, votos e detalhe.
4. Planta interativa da ESTG e integração com sistemas da escola.
5. Notificações por email e painel de administração.
6. Mais testes E2E e auditoria de acessibilidade.
