# Acesso ADMIN às oportunidades com contexto empresarial

## 2026-11-11 — Integração com o bypass ADMIN validado pelo Backend

### Contexto e problema

O Backend implementou um bypass temporário para ADMIN ativo vinculado a uma empresa ativa. Nessas condições, login/refresh fornecem TEAMS e entitlements de sessão, o perfil empresarial autenticado apresenta o papel COMPANY_OWNER e a assinatura real continua vazia quando não existe contratação. O gate do frontend exigia plano e feature na assinatura real e, assim, bloqueava a integração.

### Solução e decisões técnicas

- O BFF de acesso continua consultando `GET /companies/me/profile` com o token autenticado. O papel ADMIN é lido das claims do token no servidor; não é aceito como parâmetro do navegador.
- O BFF marca `developmentBypass` apenas se o papel autenticado for ADMIN, o perfil empresarial retornado for COMPANY_OWNER e a assinatura real vier sem plano, status e feature OPPORTUNITIES. Falha, ausência de vínculo ou papel diferente não habilitam o bypass.
- O gate pula somente as verificações de plano/feature para esse caso confirmado. A assinatura segue nula no DTO e as permissões por perfil continuam aplicadas. Cada operação continua sendo autorizada pelo Backend.
- O bypass não modifica `/subscriptions/me`, não cria assinatura e não altera os fluxos de cobrança. A integração é temporária e deve ser removida quando a assinatura real estiver pronta; seguir o guia `admin-company-development-bypass.md` no Backend.

### Arquivos afetados

- `features/opportunities/access-route.server.ts`: validação contextual no BFF.
- `features/opportunities/access-types.ts` e `access-policy.ts`: marcador temporário de apresentação.
- `features/opportunities/components/opportunity-access-gate.tsx`: condição de liberação do gate.
- `features/opportunities/access-policy.test.ts`: teste para garantir que bypass não simula plano/feature real.

### Comportamento esperado e demonstração

Entre com ADMIN ativo vinculado a uma empresa ativa sem assinatura real e abra uma rota de oportunidades: o BFF deve receber perfil COMPANY_OWNER e retornar `developmentBypass: true`, mantendo plano/status nulos e lista de features vazia; o gate libera a tela como proprietário. ADMIN sem empresa ativa não obtém perfil e permanece bloqueado. Empresa com assinatura real segue as regras normais, e os demais papéis não recebem o marcador.

### Validações e limitações

Validações automatizadas e checagem de tipos serão registradas após execução. A demonstração exige Backend com o bypass informado e conta ADMIN ativa realmente vinculada; o frontend não valida por conta própria o estado do banco.
## 2026-11-11 — Investigação da proteção das rotas

### Contexto e problema

Foi solicitada a liberação das rotas protegidas de `/oportunidades` para contas `ADMIN` vinculadas a uma empresa pelo bypass temporário de desenvolvimento já validado no backend. O frontend protege essas páginas com `OpportunityAccessGate`, que carrega `/api/opportunities/access`, exige plano ativo e feature `OPPORTUNITIES`, e só então valida permissões por função.

### Contratos encontrados

- A sessão frontend lê do JWT somente `status` e `role` em `/api/session`; não contém `companyId` nem um identificador de empresa selecionada.
- `/api/opportunities/access` consulta `GET /companies/me/profile`. Seu parser aceita somente papéis `COMPANY_OWNER` e `COMPANY_MEMBER`; o contrato upstream também não declara `ADMIN` no perfil.
- O guard backend de oportunidades reconhece `ADMIN` com `companyId` igual ao contexto autenticado, deriva permissões de proprietário e ainda exige empresa ativa, plano e entitlement. A resposta de erro não carrega um DTO de autorização de leitura para o frontend.
- A área não possui seletor global de empresa. Portanto, não existe no frontend um evento/estado de empresa selecionada cuja mudança pudesse compor a chave do cache ou ser enviado conforme contrato.

### Resultado e decisão técnica

Esta entrada é **temporária e documental**: nenhuma exceção de autorização foi aplicada no frontend. A sessão `ADMIN` isolada não comprova contexto empresarial; ignorar assinatura no gate esconderia os bloqueios reais do backend, e `GET /companies/me/profile` não oferece perfil para o ADMIN vinculado. O contrato atual não permite distinguir com segurança um ADMIN sem empresa de um ADMIN com empresa, nem cumprir a atualização ao trocar/remover o contexto. Billing e as proteções atuais permanecem intactos.

### Arquivos inspecionados

- `features/opportunities/access-route.server.ts`, `access-policy.ts`, `access-types.ts`, `use-opportunity-access.ts` e `components/opportunity-access-gate.tsx`;
- `shared/auth/session-context.tsx` e `app/api/session/route.ts`;
- Backend compartilhado: `src/infra/http/company/controllers/get-company-profile.controller.ts` e `src/infra/http/opportunities/opportunity-access.ts`.

### Validações e limitações

- Inspeção de código e contratos concluída; nenhuma alteração de código foi mantida.
- Testes, TypeScript, lint e build não foram executados porque o fluxo não pôde ser implementado de forma segura apenas no frontend.
- A validação Swagger mencionada pelo solicitante não foi repetida nesta tarefa. Os cinco critérios permanecem pendentes de um contrato de frontend/backend que exponha o contexto/decisão autorizada para ADMIN e invalide/recarregue esse contexto quando ele mudar.

### Como reverter/remover

Não há bypass de frontend para remover. Para encerrar esta anotação temporária, apague o arquivo `docs/branch-updates/bypass-opportunities.md` quando a integração for concluída ou a investigação for descartada. Se uma exceção temporária for implementada futuramente, mantenha-a isolada do billing, condicionada à confirmação de vínculo/contexto autorizada pelo backend e registre aqui os arquivos e passos específicos para removê-la; ao receber do backend permissões e entitlements efetivos junto do contexto atualizado, remova a exceção e volte a renderizar o gate estritamente com essa decisão.

### Como demonstrar

Com o contrato atual, testar `/oportunidades/carteira` em sessão ADMIN com e sem empresa não demonstra corretamente a feature: a consulta `/api/opportunities/access` depende do perfil empresarial e da resposta correspondente do backend. Para concluir o ajuste, o backend precisa disponibilizar no endpoint de acesso um contexto confiável de ADMIN vinculado, acompanhado das permissões/entitlements efetivos e atualizado após troca ou remoção da empresa; o frontend então poderá renderizar o mesmo estado autorizado sem regra de billing paralela.
