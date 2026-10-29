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
