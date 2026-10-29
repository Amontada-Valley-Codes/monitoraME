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
