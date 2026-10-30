# Atualizações da branch `feat-admin-routes`

Este arquivo acumula mudanças desta branch e seus efeitos para revisão e demonstração.

## 30 de outubro de 2026 — Integração do painel administrativo ao contrato da API

### Contexto e problema

O documento `admin-routes.md` define rotas protegidas para criação de contas ADMIN, revisão de solicitações de acesso empresarial e administração do catálogo de billing. A interface existente ainda usava respostas e formatos diferentes dos serializados pelo backend, misturava regras de pagamento com aprovação de empresa, não expunha todo o ciclo de produtos arquivados e podia substituir falhas reais por dados de demonstração. O contrato não define endpoints para agregar os indicadores do dashboard nem para listar e alterar empresas em geral.

### Solução e decisões técnicas

- Adicionada a tela `/admin/contas`, com validação de campos no servidor e encaminhamento autenticado para `POST /admin/accounts`. A página e a rota exigem ADMIN.
- A revisão de acesso busca solicitações pendentes e concluídas com paginação, combina histórico de revogações e normaliza os nomes reais do backend, incluindo `company.legalName`. Aprovar uma solicitação em análise ativa a empresa, rejeições aparecem como estado próprio e a suspensão continua separada do cancelamento ou reembolso da assinatura.
- O catálogo de billing agora aceita entidades serializadas em `_id`/`props` e o retorno composto `{ product, price }`, mantendo compatibilidade com a lista ativa de planos. Foram adicionadas rotas locais para listar arquivados, restaurar e excluir permanentemente; as confirmações explicam que a restauração ativa todos os preços e que a exclusão não remove objetos Stripe e pode ser impedida por histórico de assinaturas.
- Fixtures só são usadas na sessão explicitamente demonstrativa de desenvolvimento. Falhas de API em sessões ADMIN reais são exibidas como erro e não viram dados falsos.
- Dashboard e listagem geral de empresas continuam identificados como demonstrativos porque o markdown não fornece endpoints correspondentes; nenhuma rota de API foi inventada para esses dados.

### Arquivos afetados

- `app/admin/contas/page.tsx`, `app/api/admin/accounts/route.ts`, `features/admin/accounts/admin-accounts-page.tsx` e `features/admin/components/admin-sidebar.tsx` — criação protegida de administradores e navegação;
- `app/api/admin/billing/products/archived/route.ts`, `app/api/admin/billing/products/[id]/restore/route.ts`, `app/api/admin/billing/products/[id]/permanent/route.ts`, `app/api/admin/billing/products/[id]/route.ts`, `features/admin/billing/` — proxies, normalização de respostas, ciclo de arquivamento/restauração/exclusão e confirmações;
- `features/admin/cnpj-review/` — paginação, conversão dos contratos, revisão, estados rejeitados, auditoria, revogação e reversão;
- `features/admin/server/admin-gate.tsx`, `features/admin/dashboard-page.tsx` — sessão real versus demonstrativa e indicação de dados de demonstração;
- `docs/branch-updates/feat-admin-routes.md` — registro cumulativo desta branch.

### Comportamento esperado

Uma conta ADMIN autenticada pode criar outra conta ADMIN, revisar todas as páginas de solicitações, aprovar apenas solicitações em análise, suspender apenas empresas ativas e reverter revogações vigentes. No billing, pode consultar planos ativos e arquivados, criar/editar/arquivar, restaurar e solicitar exclusão permanente com os efeitos descritos pelo backend. Usuários sem sessão ou sem papel ADMIN não recebem acesso pelas rotas locais; o backend continua sendo a autoridade final. Erros da API aparecem ao administrador sem fallback silencioso para fixtures.

### Validações executadas e limitações

- `npx.cmd next typegen` — concluído;
- `npx.cmd tsc --noEmit` — concluído sem erros;
- `npx.cmd eslint app/api/admin features/admin/accounts features/admin/billing features/admin/cnpj-review features/admin/components/admin-sidebar.tsx features/admin/dashboard-page.tsx features/admin/server/admin-gate.tsx app/admin/contas` — concluído sem erros;
- `git diff --check` — concluído sem erros;
- Testes automatizados não foram executados. Não foi feita validação no navegador nem chamada contra ambiente remoto. Dashboard e listagem geral de empresas seguem como demonstração até o backend publicar endpoints para esses recursos.

### Como demonstrar

Entre com uma conta ADMIN, abra `/admin/contas` e crie uma conta com nome, CPF, e-mail e senha válidos. Em `/admin/cnpj-review`, confira solicitações pendentes/concluídas, aprove uma solicitação `UNDER_REVIEW`, consulte a auditoria e teste suspensão/reversão em uma empresa ativa. Em `/admin/precos`, sincronize o catálogo, arquive e restaure um produto e confira os avisos de preços e Stripe antes de excluir permanentemente. Acesse `/admin` e `/admin/empresas` para confirmar que os dados demonstrativos estão identificados.

## 30 de outubro de 2026 — Ação explícita para desarquivar produtos

### Contexto e solução

A restauração já possuía integração com `PATCH /admin/billing/products/:id/restore`, mas o controle na lista de arquivados era apresentado como “Restaurar”, sem explicitar que desarquivava o produto. A ação agora aparece como botão “Desarquivar” e abre um diálogo “Desarquivar produto?” antes de chamar a rota. O diálogo informa que o produto volta à lista ativa e que todos os preços associados serão reativados. Após sucesso, a resposta atualiza o catálogo e o item deixa a lista de arquivados.

### Arquivos afetados

- `features/admin/billing/billing-page.tsx` — ação “Desarquivar” nos cartões arquivados e abertura do diálogo;
- `features/admin/billing/components/billing-confirmations.tsx` — confirmação, estado pendente e apresentação de erros;
- `docs/branch-updates/feat-admin-routes.md` — registro da alteração.

### Validações e limitações

O fluxo foi rastreado da ação até o proxy local `/api/admin/billing/products/:id/restore`, que encaminha `PATCH` autenticado ao endpoint documentado do backend. Validação automatizada e navegação no browser não foram executadas nesta alteração.

### Como demonstrar

Em `/admin/precos`, selecione “Arquivados”, clique em “Desarquivar” em um produto, confirme no diálogo e verifique que a tela informa sucesso e o produto passa para a lista “Ativos”.

## 30 de outubro de 2026 — Diretório administrativo de empresas, contas e leads

### Contexto e problema

O novo contrato de diretório disponibiliza `GET /admin/companies`, `GET /admin/accounts` e `GET /admin/leads`, com acesso exclusivo a ADMIN e paginação. A tela de empresas ainda exibia fixtures mesmo em sessão administrativa real; a tela de contas permitia criar um ADMIN, mas não consultava a lista de contas; e ainda não existia tela de leads.

### Solução e decisões técnicas

- Criados proxies locais privados para empresas, contas e leads. Eles validam página e tamanho (1–100, padrão 20), validam o filtro `subscription` (`active`, `none`, `all`) para empresas e repassam o Bearer token httpOnly ao backend. A listagem GET de contas compartilha `/api/admin/accounts` com o POST de criação já existente.
- Criada uma camada de serviço tipada, com paginação server-side, atualização, erros visíveis e validação dos metadados de resposta. Respostas privadas usam `no-store`.
- A página `/admin/empresas` usa o diretório real na sessão ADMIN autenticada; o filtro de assinatura é aplicado pelo backend. A demonstração anterior permanece disponível somente na sessão demonstrativa, sem oferecer ações de escrita que não existem nesse contrato.
- `/admin/contas` agora consulta contas paginadas e mantém o formulário de criação de administradores. A lista limita a exibição aos campos documentados e não mostra CPF, telefone ou hash de senha.
- Criada `/admin/leads` para listar contas em `ONBOARDING`, com telefone opcional e paginação. As telas reais de diretório não fazem requisições usando sessão demonstrativa sem token.
- Adicionada navegação para Contas e Leads no painel.

### Arquivos afetados

- `app/api/admin/companies/route.ts`, `app/api/admin/accounts/route.ts`, `app/api/admin/leads/route.ts` — proxies e validação de query;
- `features/admin/directory/` — tipos, cliente autenticado via rotas locais, estado de consulta, tabela e páginas;
- `features/admin/companies-page.tsx`, `features/admin/accounts/admin-accounts-page.tsx`, `app/admin/leads/page.tsx` — integração das três páginas;
- `features/admin/components/admin-sidebar.tsx` — navegação;
- `docs/branch-updates/feat-admin-routes.md` — documentação cumulativa.

### Comportamento esperado

Com uma sessão ADMIN real, `/admin/empresas` carrega todas as empresas e permite filtrar no backend por assinatura ativa ou ausência de assinatura ativa; `/admin/contas` lista contas e permite criar contas ADMIN; `/admin/leads` lista cadastros ainda em onboarding. Os controles de página e tamanho consultam a API de novo. Erros e estados sem resultados são apresentados sem substituir falhas por fixtures. Sessões demonstrativas mostram a indisponibilidade do diretório real de forma explícita.

### Validações executadas e limitações

- `npx.cmd next typegen` — concluído;
- `npx.cmd tsc --noEmit` — concluído sem erros;
- `npx.cmd eslint app/api/admin/accounts/route.ts app/api/admin/companies/route.ts app/api/admin/leads/route.ts app/admin/leads/page.tsx features/admin/accounts/admin-accounts-page.tsx features/admin/companies-page.tsx features/admin/components/admin-sidebar.tsx features/admin/directory` — concluído sem erros após corrigir uma atualização de estado no hook;
- `npm.cmd run build` — concluído; o mapa inclui `/admin/leads`, `/api/admin/companies`, `/api/admin/accounts` e `/api/admin/leads`;
- `git diff --check` — concluído;
- Testes automatizados e navegação no browser não foram executados. Não houve consulta a um backend remoto nesta alteração.

### Como demonstrar

Entre com uma conta ADMIN autenticada e abra `/admin/empresas`; altere o filtro de assinatura, o tamanho da página e navegue pelos resultados. Abra `/admin/contas` para consultar contas e criar uma conta administrativa, confirmando que a lista é atualizada. Abra `/admin/leads` para consultar contas em onboarding. Em sessão demonstrativa de desenvolvimento, confirme que a tela informa que o diretório exige autenticação real.

## 30 de outubro de 2026 — Remoção do acesso Google indisponível no login

### Contexto e solução

A tela de login mostrava “Continuar com Google”, mas o botão apenas exibia uma mensagem informando que a autenticação ainda não estava habilitada. Removi o botão, o separador visual “ou” e o aviso associado; login por e-mail e senha, recuperação e cadastro permanecem disponíveis.

### Arquivos afetados

- `components/login-form.tsx` — remove a opção de autenticação Google ainda indisponível;
- `docs/branch-updates/feat-admin-routes.md` — registro cumulativo.

### Validações

`npx.cmd eslint components/login-form.tsx`, `npx.cmd tsc --noEmit` e `git diff --check` passaram. O aviso de erro do formulário por toast foi mantido. Não executei testes automatizados nem validação visual no navegador.

### Como demonstrar

Abrir `/login` e conferir que a tela apresenta somente os campos de e-mail e senha, o botão “Entrar” e o link para criar conta.

## 30 de outubro de 2026 — Logo oficial no painel administrativo

### Contexto e solução

O sidebar administrativo desenhava a marca por meio de um componente SVG próprio, em vez de usar os arquivos oficiais de `/public/brand`. A navegação agora usa o wordmark azul com texto escuro no tema claro e a versão clara no tema escuro. As imagens são decorativas dentro do link que já fornece o nome acessível “MonitoraME — painel administrativo”.

### Arquivos afetados

- `features/admin/components/admin-sidebar.tsx` — troca a marca vetorial inline pelos assets oficiais com variante por tema;
- `docs/branch-updates/feat-admin-routes.md` — registro cumulativo.

### Validações e limitações

`npx.cmd eslint features/admin/components/admin-sidebar.tsx components/login-form.tsx`, `npx.cmd tsc --noEmit` e `git diff --check` passaram. Não foi feita captura visual no navegador.

### Como demonstrar

Abrir uma página `/admin` em tema claro e escuro e confirmar que a marca horizontal permanece legível no sidebar.

## 30 de outubro de 2026 — Alinhamento das expectativas de testes ao contrato

### Contexto e problema

O log de CI anexado indicou três falhas em duas suítes: a expectativa de arquivamento mantinha preços ativos, e dois casos rejeitavam o motivo `curto`, embora o contrato aceite motivos não vazios de 1 a 2000 caracteres.

### Solução e decisões técnicas

Atualizei os testes para validar o comportamento implementado e documentado: arquivar mantém o produto na lista e desativa seus preços associados; motivo vazio é inválido, enquanto a validação de rota retorna `422` para esse corpo. O comentário da rota de aprovação foi corrigido para descrever a ativação da empresa. Nenhuma regra runtime foi alterada para acomodar as expectativas antigas.

### Arquivos afetados

- `features/admin/billing/billing.test.ts` — expectativa de preços inativos no arquivamento;
- `features/admin/cnpj-review/cnpj-review.test.ts` — motivos vazios como inválidos, em vez de motivos curtos válidos;
- `features/admin/cnpj-review/cnpj-review-routes.server.ts` — comentário alinhado ao efeito real de aprovação;
- `docs/branch-updates/feat-admin-routes.md` — registro cumulativo.

### Validações executadas e limitações

- `npx.cmd vitest run features/admin/cnpj-review/cnpj-review.test.ts features/admin/billing/billing.test.ts` — 2 arquivos e 24 testes passaram;
- `npx.cmd vitest run` — 30 arquivos e 215 testes passaram;
- `npx.cmd tsc --noEmit`, ESLint nos três arquivos alterados e `git diff --check` — concluídos sem erros;
- Não houve validação contra serviço remoto.

### Como demonstrar

Executar as duas suítes administrativas ou a suíte completa. As expectativas agora correspondem ao contrato de arquivamento e à validação mínima do motivo de revogação.
