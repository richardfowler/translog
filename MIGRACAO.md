# TransLog — migração para React

O sistema roda hoje em **React 19 + Vite + TypeScript**, com HeroUI v3 e
Tailwind v4. O frontend Vanilla original foi removido depois da validação
(veja *Rollback*).

O backend **não mudou**: mesmo banco, mesmas rotas, mesmos contratos de API,
mesma autenticação. A única alteração foi aditiva e é o que permite a volta
atrás (veja *Rollback*).

---

## Rodar em desenvolvimento

```bash
npm install
npm run dev        # backend em :3000 (serve o build do React, se existir)
npm run dev:web    # Vite em :5173, com proxy de /api, /img e /docs para :3000
```

Trabalhe em `http://localhost:5173` — é lá que o hot reload funciona.
O `:3000` serve o **build** (`npm run build`), não o código-fonte.

Variáveis de ambiente: copie `.env.example` para `.env`. Nenhuma delas entra
no bundle do navegador — não existe variável `VITE_` no projeto, de propósito.

## Verificar antes de subir

```bash
npm run typecheck   # tsc --noEmit, modo strict
npm run build       # vite build → frontend/dist
npm run test:e2e    # ~240 verificações contra o backend e o PostgreSQL reais
```

Os testes ponta a ponta precisam do backend em `:3000`, do PostgreSQL no ar e
do `DATABASE_URL` exportado — eles conferem valores **no banco**, não só o que
a tela escreveu. Sem o `psql` instalado (comum no Windows), as consultas saem
por `tests/e2e/_psql.cjs`, que usa o driver `pg` do próprio projeto. O banco
precisa ser UTF-8, e `RATE_LIMIT_FATOR=20` no `.env` evita que a sequência de
logins das suítes esbarre no limite de tentativas (só vale fora de produção).

## Deploy no Render

| Campo | Valor |
| --- | --- |
| Build Command | `npm install && npm run build` |
| Start Command | `npm start` |
| Node | `>= 18` (declarado em `engines`) |

O Render instala com `NODE_ENV=production`, que pula as `devDependencies`. É
por isso que `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite` e `tailwindcss`
estão em `dependencies`: sem elas o build não roda. `typescript` e os `@types`
ficam em `devDependencies` porque `vite build` não os usa.

Confirmado num checkout limpo com `npm ci --omit=dev` + `npm run build`,
gerando os mesmos arquivos do build local.

---

## Rollback

O frontend Vanilla foi **removido** (Fase 19, concluída). O `backend/server.js`
serve só `frontend/dist`, mais `/img` e `/docs` de `frontend/`. Sem o build, a
API continua no ar e a tela responde 503 pedindo o `npm run build`.

**Para voltar ao sistema antigo:** `git revert` do commit que removeu o
Vanilla + deploy. Não há mais volta sem código.

`frontend/img/` e `frontend/docs/` ficam para sempre.

---

## Fase 19 — concluída

- [x] `frontend/index.html`, `frontend/js/`, `frontend/css/`, `frontend/vendor/`
- [x] o fallback em `backend/server.js` (o `temBuildReact` e o `VANILLA`),
      deixando só `frontend/dist` mais os estáticos de `/img` e `/docs`

---

## Pendências conhecidas

**`xlsx` — resolvido.** A 0.18.5 do npm tinha falha alta (CVE-2023-30533,
prototype pollution, e um ReDoS). A versão corrigida não é publicada no npm, só
no CDN do próprio SheetJS; o `package.json` aponta para
`https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`. Para atualizar, troque a
versão nessa URL. `npm audit --omit=dev` fica em zero.

**Avisos herdados do Express 4** (`qs`) resolvidos com `npm audit fix`.

---

## Achados no sistema original

Encontrados durante a migração e registrados aqui porque são do sistema antigo,
não da migração. Nenhum deles teve o comportamento alterado sem necessidade.

- `.stat-r` é usada 8× no `app.js` e nunca teve regra de CSS (só `.stat-l`
  existe). A regra foi escrita na versão React.
- `.card-chev` idem — só `.nav-card-chev` tinha regra.
- `salvarRota()` e `abrirRota()` escreviam o erro em `rep-erro` (o modal de
  reprovação) em vez de `mr-erro`: erro ao criar rota não aparecia para quem
  estava criando.
- `salvarMot()` engolia falha ao gravar a CNH com um `.catch(() => {})`.
- Telefone e CNH mascarados eram reenviados ao salvar, e o servidor recusava:
  operador e colaborador não conseguiam editar **nenhum** campo de motorista.
- `preencherMeses('mf-mes')` roda em todo login e não faz nada — `#mf-mes` não
  existe mais no HTML. Os filtros `mes` e `quinzena` de `GET /fechamentos`
  continuam no servidor e nenhuma tela os envia.
- `API.calcularFrete` e `API.diarias` estão declarados no `api.js` e nunca são
  chamados pelo `app.js`.
- A fonte `Prompt` é carregada no `<head>` e nunca usada (o CSS usa Inter).
- O modal de recusa montava o título como `Reprovar o ${oQue}` e o ajuste
  passava `oQue = 'o ajuste pedido'`, saindo "Reprovar o o ajuste pedido".
- `stGenericos` acumulava os ScrollTriggers criados e nunca era esvaziado:
  navegar entre as seções empilhava gatilho sobre gatilho.
