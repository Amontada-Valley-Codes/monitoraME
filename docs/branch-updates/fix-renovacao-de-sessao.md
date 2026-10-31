# Atualizações da branch `fix/renovacao-de-sessao`

Este arquivo registra alterações desta branch para facilitar revisão e demonstração.

## 30 de outubro de 2026 — Renovação única da sessão e fim das quedas por reuso do refresh token

### Contexto e problema

O access token vale 15 minutos. Depois disso, o frontend usa o refresh token para obter um par novo em `POST /sessions/refresh`. O backend rotaciona o refresh token a cada uso e, se o mesmo token chegar de novo, trata como reuso, revoga a sessão (`REFRESH_TOKEN_REUSE`) e o usuário é deslogado.

No frontend, seis pontos renovavam a sessão de forma independente: `/api/session/refresh`, `/api/accounts/me`, o proxy do Analytics (`app/api/analytics/tce/_proxy.ts`), a revogação de sessão (logout), o helper do cadastro de empresa (`refreshSessionCookies`) e o cliente do cadastro de empresa. Ao abrir uma tela depois dos 15 minutos, vários deles disparavam ao mesmo tempo com o mesmo refresh token: o primeiro renovava e os demais eram vistos como reuso, derrubando a sessão. Sintomas: "Perfil indisponível" no topo do Analytics, a janela de cadastro de visitante aparecendo para quem estava logado e o retorno inesperado à tela de login.

Dois pontos também perdiam os tokens novos: `/api/accounts/me` não gravava o par novo quando a consulta da conta falhava depois de renovar, e o proxy do Analytics apagava os cookies quando a consulta repetida falhava, mesmo com a renovação bem-sucedida.

### Solução e decisões técnicas

- `lib/http/session-tokens.server.ts` passa a ser o único ponto de renovação no servidor:
  - pedidos simultâneos com o mesmo refresh token compartilham uma única chamada ao backend;
  - por 30 segundos, quem chega atrasado com o cookie antigo recebe o par novo já obtido, sem reenviar ao backend o token rotacionado;
  - falhas não ficam guardadas, e a próxima tentativa consulta o backend de novo;
  - `setSessionCookies` substitui `access_token` e `refresh_token` sempre juntos, de modo que o navegador nunca mantém o refresh token antigo, conforme combinado com o responsável pelo backend.
- `proxy.ts` renova a sessão uma única vez antes de a página renderizar, quando o access token venceu. Layouts e Server Components não conseguem gravar cookies nesta versão do Next.js (a documentação de `cookies` restringe a escrita a Server Functions e Route Handlers); no proxy, o par novo segue para a página por `NextResponse.next({ request })` e para o navegador na mesma resposta.
- Os demais pontos do servidor usam o helper. Só uma recusa do backend (4xx, regra de `shared/auth/refresh-failure.ts`) encerra a sessão; backend indisponível mantém os cookies.
- `/api/accounts/me` e o proxy do Analytics separam a renovação da consulta: o par novo sempre chega ao navegador, mesmo se a consulta seguinte falhar.
- No navegador, o cadastro de empresa passa a usar `refreshSessionAcrossTabs`, a renovação compartilhada entre abas.

### Arquivos afetados

- `lib/http/session-tokens.server.ts` e `lib/http/session-tokens.server.test.ts` — helper único de renovação, cookies e validade do access token, com testes;
- `proxy.ts` — renovação antes da página e repasse dos cookies novos;
- `app/api/session/refresh/route.ts` — usa o helper;
- `app/api/accounts/me/route.ts` — usa o helper e não perde o par novo quando a conta falha;
- `app/api/analytics/tce/_proxy.ts` — usa o helper e não apaga a sessão quando só a consulta falha;
- `features/auth/session-revocation.server.ts` — logout usa o helper;
- `features/company-access/infrastructure/backend.server.ts` — `refreshSessionCookies` usa o helper;
- `features/company-access/infrastructure/company-access-api.ts` — renovação compartilhada entre abas.

### Comportamento esperado

- Com o access token vencido, abrir qualquer tela protegida mantém a pessoa logada; os cookies `access_token` e `refresh_token` são trocados por um par novo.
- Várias chamadas ao mesmo tempo depois dos 15 minutos não derrubam a sessão.
- Refresh token recusado pelo backend (expirado ou revogado) encerra a sessão e leva ao login/cadastro.
- Backend fora do ar não apaga a sessão; as telas mostram indisponibilidade.

### Validações executadas

- `npx tsc --noEmit`: sem erros.
- `npm run lint`: sem erros.
- `npx vitest run`: 229 testes passando, sendo 6 novos do helper (renovação única para pedidos simultâneos, par novo para quem chega atrasado, nova consulta depois da janela, falha não guardada, troca dos dois cookies e validade do access token). Os testes precisam rodar sem `BACKEND_API_URL`/`PIPELINE_API_URL` definidas, como já acontece no CI.
- `npm run build` com as URLs do deploy: aprovado, com o Proxy gerado.
- Verificação manual no navegador contra o deploy (31/10/2026): aprovada. Com o access token vencido, a pessoa continuou logada ao recarregar a tela protegida, sem ser levada ao login nem à janela de cadastro de visitante.

### Limitações

- O proxy e os route handlers podem rodar com memórias separadas. Se uma chamada de API já estiver em andamento exatamente no instante de uma navegação com o access token vencido, ainda existe uma janela pequena de reuso. Só uma tolerância no backend para o refresh token anterior eliminaria esse caso; ficou registrado e não foi alterado.
- O cache de 30 segundos é por processo. Com várias instâncias do frontend, cada uma tem o seu.
- O cliente de assinaturas (`features/subscriptions/subscriptions-api.ts`) passa a usar a renovação compartilhada no PR #117, que mexe no mesmo arquivo.

### Como demonstrar

1. Entrar no site e abrir uma tela protegida (por exemplo `/assinatura`).
2. Nas ferramentas do navegador (F12 → Application → Cookies → `http://localhost:3000`), apagar só o `access_token` e recarregar a página.
3. Conferir que a pessoa continua logada, que um `access_token` novo aparece e que o `refresh_token` mudou.
4. Repetir em outras telas. Alternativa sem ferramentas: ficar 16 minutos sem interagir e então navegar; a sessão deve continuar ativa.
