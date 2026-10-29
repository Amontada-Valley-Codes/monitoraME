# Atualizações da branch `feat-production-url`

## 29 de outubro de 2026 — Leitura do ambiente no gate administrativo

### Contexto e problema

No runner Linux, três verificações de `getAdminAccess` falharam porque a decisão de habilitar o perfil demonstrativo variou entre `NODE_ENV=production` e `NODE_ENV=development`. O teste isolado passou no ambiente Windows local, então a falha apontava para diferença na transformação/leitura da variável de ambiente durante a execução do Vitest.

### Solução e decisão técnica

A checagem de desenvolvimento passou de `process.env.NODE_ENV` para acesso por chave (`process.env['NODE_ENV']`), preservando a mesma regra funcional e evitando a substituição estática do acesso pontuado pelo transformador. O cookie demonstrativo continua habilitado somente em desenvolvimento; funções e perfis reais continuam seguindo o token da sessão.

### Arquivos afetados

- `features/admin/server/admin-access.ts` — leitura dinâmica de `NODE_ENV`;
- `docs/branch-updates/feat-production-url.md` — registro desta correção.

### Comportamento esperado

Com `NODE_ENV=production`, a presença de cookie de perfil demonstrativo não concede acesso e uma sessão real continua indicando `demo: false`. Com `NODE_ENV=development`, a ausência de perfil real continua usando o perfil demonstrativo padrão, respeitando o cookie de seleção.

### Validações e limitações

O teste direcionado `features/admin/rules.test.ts` passou com 9 testes. A suíte completa passou com 26 arquivos e 192 testes. ESLint do arquivo alterado, `npx.cmd tsc --noEmit`, `git diff --check` e o build de produção passaram; o build gerou 48 páginas estáticas ou parcialmente pré-renderizadas. O primeiro TypeScript local encontrou um validador `.next` obsoleto que apontava para uma rota removida; o build regenerou os tipos atuais e a checagem subsequente passou.

### Como demonstrar

Executar `npm test -- features/admin/rules.test.ts` e, em seguida, `npm test`. Os testes locais confirmam que sessão real, visitante anônimo e perfil demonstrativo produzem `demo` conforme o ambiente configurado. A reprodução específica no runner Linux ainda depende de uma nova execução de CI.
