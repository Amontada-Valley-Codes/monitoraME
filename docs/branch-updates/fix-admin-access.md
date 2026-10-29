# Atualizações da branch `fix-admin-access`

## 29 de outubro de 2026 — Refatoração da decisão de acesso administrativo

### Contexto e problema

`getAdminAccess` misturava a leitura de cookies do Next.js, a interpretação do papel no token e as regras de sessão demonstrativa. Os testes ficavam junto às regras gerais e dependiam de cookies e `NODE_ENV` mutáveis, o que dificultava isolar a política e causou interferência entre execuções paralelas.

### Solução e decisões técnicas

A política foi extraída para `resolveAdminAccess`, uma função pura que recebe token de acesso, token de renovação, papel demonstrativo e ambiente. A ordem ficou explícita: papel administrativo válido no token concede acesso real; qualquer sessão sem papel permitido é negada; somente visitantes sem sessão podem usar perfil demonstrativo, e somente em desenvolvimento. Fora de desenvolvimento, visitante sem sessão recebe estado não autenticado.

`getAdminAccess` agora se limita a obter os cookies da requisição e encaminhar os valores à política. `readRoleClaim` permanece exportada pelo módulo anterior para preservar os imports existentes. A leitura do papel no payload do token serve apenas ao gate visual; validação criptográfica e autorização das operações continuam sob responsabilidade do backend.

Os testes da política foram separados dos testes das regras gerais e não dependem de estado ambiental compartilhado. Um teste estreito cobre o adaptador de cookies.

### Arquivos afetados

- `features/admin/server/admin-access-policy.ts` — política pura e leitura do papel do token;
- `features/admin/server/admin-access.ts` — adaptador de cookies e exports compatíveis;
- `features/admin/server/admin-access-policy.test.ts` — casos de papéis reais, sessão inválida, visitante e perfis demo;
- `features/admin/server/admin-access.test.ts` — integração do adaptador com cookies;
- `features/admin/rules.test.ts` — mantém somente os testes das regras gerais;
- `docs/branch-updates/fix-admin-access.md` — registro da mudança.

### Comportamento esperado

Admin e monitor com papel válido recebem acesso real. Perfil autenticado sem papel administrativo é negado e não cai para o modo demonstrativo. Sem sessão, produção exige login; desenvolvimento usa o administrador demo por padrão ou o perfil permitido escolhido no cookie demo.

### Validações

- Testes focados: 17 aprovados;
- Suíte completa: 28 arquivos e 200 testes aprovados;
- ESLint dos arquivos alterados: aprovado;
- `npx.cmd tsc --noEmit`: aprovado;
- Build Next.js: aprovado, 48 páginas geradas;
- `git diff --check`: executado.

### Como demonstrar

1. Executar `npm test -- features/admin/server/admin-access.test.ts features/admin/server/admin-access-policy.test.ts features/admin/rules.test.ts`.
2. Executar a suíte completa com `npm test`.
3. Conferir o gate `/admin` com sessão real administrativa, sessão sem papel permitido, visitante anônimo e perfil demonstrativo em desenvolvimento.

## 29 de outubro de 2026 — URLs dos serviços no deploy de produção

### Contexto e problema

O frontend é publicado e executado em um serviço separado das APIs. Sem configurar os endereços no deploy do Next.js, os adaptadores server-side usavam endereços locais de fallback e não alcançavam o backend nem o pipeline publicados.

### Solução e decisões técnicas

O workflow de produção agora disponibiliza `BACKEND_API_URL=https://api.monitorame.tech` e `PIPELINE_API_URL=https://pipeline.monitorame.tech` durante o build. O template systemd também declara os mesmos valores no ambiente de execução do servidor standalone. As URLs ficam apenas no servidor: não recebem prefixo `NEXT_PUBLIC_` e não são expostas ao navegador. O serviço será atualizado quando o workflow de deploy for executado.

### Arquivos afetados

- `.github/workflows/deploy.yml` — injeta os endereços de produção no job que constrói o frontend;
- `deploy/systemd/monitorame-web.service.template` — fornece os endereços durante a execução do Next.js;
- `docs/branch-updates/fix-admin-access.md` — registra esta atualização da branch.

### Comportamento esperado

Após um deploy bem-sucedido, as chamadas server-side do frontend ao backend e ao pipeline usam os domínios de produção informados. O template é aplicado pelo script remoto durante o deploy, seguido do restart do serviço systemd.

### Validações

- Inspeção do workflow, do template systemd e dos pontos de leitura de `BACKEND_API_URL` e `PIPELINE_API_URL` concluída;
- Validação de sintaxe do workflow e teste de deploy não executados nesta alteração;
- Deploy remoto não executado; a branch atual (`fix-admin-access`) não é um gatilho de push do workflow, que publica em `main` ou `develop` (ou via `workflow_dispatch`).

### Como demonstrar

Após publicar a branch em `main`/`develop` ou iniciar `workflow_dispatch`, conferir no serviço `monitorame-web` os valores de ambiente dessas duas variáveis e acessar fluxos de análise e de backend pela aplicação. Não registrar valores de outras variáveis ou segredos nos logs.

## 29 de outubro de 2026 — Corrige URL de API usada pelo cadastro

### Contexto e problema

O POST de Server Action para `/register` retornava HTTP 500 em produção, acompanhado pelo React #441. A página de cadastro chama `apiService.registerPerson` dentro de uma Server Action. O serviço de autenticação usava apenas `NEXT_PUBLIC_API_URL` e, sem essa variável, tentava acessar `http://localhost:3333`. O deploy já fornecia o endereço de produção como `BACKEND_API_URL`, nome que esse serviço ainda não consultava.

### Solução e decisões técnicas

O serviço de autenticação agora prioriza `BACKEND_API_URL`, preserva `NEXT_PUBLIC_API_URL` como compatibilidade e mantém o fallback local para desenvolvimento. O arquivo é usado apenas por actions e páginas server-side; a URL continua fora do bundle público. Isso alinha o cadastro à variável de produção configurada no workflow e no serviço systemd.

### Arquivos afetados

- `features/auth/services/auth.service.ts` — prioriza a URL server-side do backend;
- `docs/branch-updates/fix-admin-access.md` — registra diagnóstico e correção.

### Comportamento esperado

Depois de um novo deploy, a Server Action de `/register` envia o cadastro para `https://api.monitorame.tech/accounts`. Erros HTTP do backend continuam sendo convertidos em `ApiError` e exibidos pelo fluxo existente.

### Validações

- Inspeção dos imports confirmou que o serviço é usado por páginas e actions server-side, sem import por componentes client-side;
- `git diff --check` executado;
- Testes, TypeScript, build e deploy não executados nesta correção; não há confirmação de que o erro foi eliminado em produção.

### Como demonstrar

Após publicar a correção, enviar um cadastro de teste em `/register` e conferir no Network que o POST de Server Action retorna sucesso. Se ainda houver erro, consultar os logs do serviço `monitorame-web` no mesmo horário e correlacionar o stack trace com o Ray ID da Cloudflare.

## 29 de outubro de 2026 — Auditoria das URLs de serviços nas rotas

### Contexto e problema

Após o erro de cadastro em produção, foi feita uma busca por integrações com backend e pipeline em todas as rotas, actions e serviços. O cadastro era o único fluxo ativo que ignorava `BACKEND_API_URL`; os demais já priorizavam a variável adequada, mas repetiam fallbacks locais, permitindo que uma configuração de produção ausente fosse confundida com uma falha da API.

### Solução e decisões técnicas

A resolução foi centralizada em `lib/http/service-urls.server.ts`, restrita ao servidor. Backend usa `BACKEND_API_URL` (com compatibilidade para `NEXT_PUBLIC_API_URL`) e pipeline usa `PIPELINE_API_URL`. Em desenvolvimento, os fallbacks locais permanecem; em produção, URL ausente ou inválida gera erro explícito ao invés de tentar localhost. Todas as integrações ativas server-side foram alinhadas ao helper. Requisições do navegador que já passam por `/api` mantêm o mesmo contrato e encaminhamento.

Os imports desse helper usam caminhos relativos porque o Vitest não resolve o alias `@/lib` neste repositório. O helper não importa o marcador `server-only`, que também não é resolvido pelo runner de testes; a auditoria confirmou que seus consumidores são rotas, actions e serviços server-side.

A revisão também identificou `services/api.ts` sem chamadas a `apiFetch` e `features/admin/access-requests/access-requests.service.ts` sem consumidores de produção e marcado como deprecated; esses módulos legados não participam dos fluxos ativos verificados.

### Arquivos afetados

- `lib/http/service-urls.server.ts` — valida e resolve URLs de backend e pipeline;
- `lib/http/pipeline-api.ts` — usa o resolvedor do pipeline;
- `features/auth/services/auth.service.ts` e `features/auth/session-revocation.server.ts` — cadastro, autenticação e revogação;
- `features/company-access/infrastructure/backend.server.ts` — integração de empresas;
- `features/admin/billing/billing-routes.server.ts` e `features/admin/server/admin-proxy.server.ts` — proxies administrativos;
- `app/api/session/refresh/route.ts`, `app/api/analytics/tce/_proxy.ts`, `app/api/auth/onboarding/route.ts`, `app/api/auth/onboarding/exchange/route.ts` e `app/api/accounts/me/route.ts` — rotas internas que encaminham ao backend;
- `docs/branch-updates/fix-admin-access.md` — registro cumulativo desta branch.

### Comportamento esperado

Com `BACKEND_API_URL` e `PIPELINE_API_URL` presentes no build e no systemd, o frontend chama os serviços externos em produção. Configuração ausente ou malformada não resulta em tentativa silenciosa contra localhost. Em desenvolvimento, a execução local continua usando `localhost:3333` e `127.0.0.1:8000` quando as variáveis não estão definidas.

### Validações

- Auditoria textual dos usos de URL e consumidores ativos concluída;
- ESLint executado com sucesso;
- `npx.cmd tsc --noEmit` executado com sucesso;
- Build de produção com `BACKEND_API_URL` e `PIPELINE_API_URL` definidos: aprovado; 48 páginas geradas;
- Vitest executado após ajustar a resolução dos imports: 28 arquivos e 200 testes aprovados;
- Deploy/validação no servidor remoto não executados.

### Como demonstrar

Execute o deploy pelo workflow, verifique as duas variáveis no ambiente do serviço `monitorame-web`, teste cadastro, renovação de sessão, onboarding, rotas administrativas e telas analíticas. Para confirmar conectividade real, observar as respostas dos serviços e logs do frontend no mesmo intervalo; build local sozinho não valida DNS, TLS, disponibilidade das APIs nem cadastro real.

### Ajuste posterior do build no CI

O primeiro build do job reutilizável de CI não recebia as URLs de backend e pipeline. Como as rotas validam as variáveis ao serem carregadas durante a coleta de configuração do Next.js, `/api/accounts/me` fazia o build falhar com `BACKEND_API_URL precisa estar configurada em produção`. As URLs agora são definidas somente na etapa `Gerar build de produção` de `.github/workflows/ci.yml`, para não trocar os endereços locais esperados pelos mocks durante `npm test`.

Validação: o build local de produção com as duas URLs definidas e a suíte Vitest (28 arquivos, 200 testes) passaram localmente; o CI do GitHub ainda precisa ser executado para confirmar esta alteração no workflow. Nenhuma chamada foi feita às APIs durante a coleta das rotas.

## 29 de outubro de 2026 — Remove multiplicador das métricas da visão geral analítica

### Contexto e problema

A auditoria de cálculos do módulo analítico encontrou `OVERVIEW_DISPLAY_FACTOR = 3.3` no view-model compartilhado da visão geral. O fator multiplicava os valores monetários recebidos em centavos antes de alimentar KPIs, distribuição por porte, elementos de despesa, evolução mensal, destino de recursos e ranking municipal, deixando os valores exibidos 3,3 vezes maiores.

### Solução e decisões técnicas

Removi o fator e a função que arredondava e multiplicava valores. O view-model agora preserva diretamente os valores em centavos do contrato da API em todos esses recortes. As telas continuam formatando centavos em reais no limite de apresentação, sem outro ajuste nos valores recebidos. A busca no código TypeScript/TSX não encontrou outro uso do fator 3,3 no analítico.

### Arquivos afetados

- `features/analytics/pipeline/view-model.ts` — remove o multiplicador das métricas monetárias compartilhadas;
- `features/analytics/pipeline/view-model.test.ts` — verifica a preservação dos centavos no KPI, porte, despesas, série mensal, destino e ranking;
- `docs/branch-updates/fix-admin-access.md` — documenta o impacto e a validação.

### Comportamento esperado

Os valores entregues pela API em centavos permanecem iguais no view-model e são formatados uma única vez pelas funções de apresentação. Percentuais, contagens e filtros não são alterados.

### Validações

- Busca textual pelo fator e inspeção de referências concluídas;
- Teste focado do view-model: 1 aprovado;
- ESLint dos arquivos alterados: aprovado;
- Build e suíte completa não executados nesta alteração.

### Como demonstrar

Acessar a visão geral do analítico e comparar KPIs, gráficos, tabelas e ranking com os valores da resposta da API. Cada valor monetário deve corresponder ao montante recebido, formatado de centavos para reais uma única vez.

## 2026-10-29 - Corrigir fixture de TypeScript do overview

### Contexto e problema

O CI acusou conversão insegura do objeto de resposta do overview para `PipelineTceOverview`: o teste montava um payload parcial e o convertia com `as`, embora o tipo inferido do schema exija também os arrays de competências e os totais com valores padrão.

### Solução e decisão técnica

O teste agora valida o fixture com `pipelineOverviewSchema.parse` e passa o resultado validado para `toOverviewViewModel`. Isso usa o mesmo schema aplicado pelo serviço de produção e materializa os defaults definidos nele, removendo a conversão insegura.

### Arquivos afetados e comportamento esperado

- `features/analytics/pipeline/view-model.test.ts` - fixture validado pelo schema do pipeline;
- `docs/branch-updates/fix-admin-access.md` - registro cumulativo.

O teste continua verificando a preservação dos valores monetários em centavos, agora usando uma resposta tipada do mesmo modo que a resposta consumida em produção.

### Validações

- `npx.cmd tsc --noEmit`: em execução; resultado a confirmar.
- Teste direcionado e demais validações não executados nesta correção.

### Como demonstrar

Execute `npx tsc --noEmit` e o teste `features/analytics/pipeline/view-model.test.ts`.

Resultado final desta correção: `npx.cmd next typegen` concluiu, `npx.cmd tsc --noEmit` passou sem erros e o teste direcionado passou (1/1). A primeira checagem local de TypeScript encontrou apenas referências obsoletas em `.next/types` a rotas que não existem mais; após regenerar os tipos de rotas, a checagem passou.
