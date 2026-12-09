# Deploy e operação

A aplicação está publicada em **<https://fixmycampus.siano.me>**.

## Componentes

| Componente | Onde | Notas |
|---|---|---|
| Frontend (Angular/Ionic) | Alojamento web de `fixmycampus.siano.me` | Build de produção com `npm run build`; fala com a API através de `apiUrl` em `frontend/src/environments/environment.prod.ts` |
| Backend (API REST + Socket.IO) | Render | Variáveis de ambiente configuradas no painel do Render (nunca no repositório) |
| Base de dados | MongoDB Atlas | Acesso restrito por utilizador próprio do projeto |
| Fotos | Cloudinary | Upload feito pelo backend; o frontend só recebe o URL |
| Verificação com IA | OpenRouter | Chave e modelo configurados no backend |

## Variáveis de ambiente do backend

Obrigatórias: `MONGODB_URI`, `JWT_SECRET` e (se aplicável) `PORT`.
Opcionais: `JWT_EXPIRES_IN`, `CLOUDINARY_CLOUD_NAME` + `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET` (ou `CLOUDINARY_URL`), `OPENROUTER_API_KEY` e `OPENROUTER_MODEL`.

Sem as variáveis do Cloudinary, o backend funciona mas os pedidos com foto respondem `503`. Sem `OPENROUTER_API_KEY`, todos os reportes ficam `Em Revisão` à espera de um técnico.

## Verificação após deploy

1. `GET /api/health` deve responder `200` com `{"estado":"ok","baseDados":"ligada"}`.
2. A documentação Swagger deve abrir em `/api-docs`.
3. O frontend deve carregar a lista pública de avarias e conseguir autenticar-se.
4. Criar um reporte com foto e confirmar que a imagem fica disponível após um novo deploy.

## Checklist de release

- [ ] Testes do backend e do frontend verdes na CI
- [ ] `npm run build` do frontend sem avisos
- [ ] Variáveis de ambiente confirmadas no Render
- [ ] Health check e Swagger a responder em produção
- [ ] `CHANGELOG.md` atualizado e tag/release criada no GitHub
