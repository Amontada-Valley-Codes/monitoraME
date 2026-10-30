# Atualizações da branch `refactor-analytic-dashboard`

Este documento reúne as alterações feitas na branch para centralizar a comunicação das rotas de Analytics TCE e manter o histórico desta entrega.

## 29 de outubro de 2026 — Integração das rotas Analytics TCE

### Contexto e problema

As telas de Analytics TCE usam rotas locais do Next.js como camada de acesso. A visão geral estadual consultava uma rota local inexistente (`/api/analytics/tce/overview`), embora o serviço dedicado do pipeline já estivesse configurado por `PIPELINE_API_URL`. Além disso, o cliente servidor chamava `/analytics/tce/overview`, mas o FastAPI publica a consulta sob o prefixo `/pipeline`. Algumas operações de fornecedores e empenhos tinham caminhos upstream divergentes do contrato enviado, e o proxy do backend mantinha respostas autenticadas em cache compartilhado por caminho/corpo, sem separar sessões.

### Solução e decisões técnicas

A visão geral estadual agora consulta `/api/pipeline/tce/overview`, cujo handler usa o cliente configurado por `PIPELINE_API_URL` e chama o endpoint upstream publicado `/pipeline/tce/overview`. Ela é a única operação do módulo Analytics TCE que acessa diretamente o serviço Pipeline. Fornecedores, panorama municipal, empenhos e comparações seguem pelo proxy do backend em `BACKEND_API_URL`; o panorama municipal usa o caminho literal documentado `/analytics/tce/overview/munipal`.

As URLs legadas locais de despesas continuam disponíveis por compatibilidade, mas apontam para os endpoints canônicos de empenhos do backend. O proxy deixa de compartilhar respostas de operações autenticadas entre usuários e repassa `X-Request-ID` e `X-Cache` devolvidos pelo backend, sempre indicando `private, no-store` ao navegador. `getBackendApiUrl` passa a depender de `BACKEND_API_URL`, sem recorrer ao nome legado `NEXT_PUBLIC_API_URL`.

### Arquivos afetados

- `features/analytics/pipeline/use-overview.ts` — direciona a consulta para a rota Next que usa o pipeline;
- `app/api/pipeline/tce/overview/route.ts` e `lib/http/pipeline-api.ts` — handler e configuração por `PIPELINE_API_URL` (já existentes);
- `features/analytics/pipeline/service.ts` — chama o endpoint publicado `/pipeline/tce/overview`;
- `app/api/analytics/tce/_proxy.ts` — proxy autenticado do backend, sem cache compartilhado e com repasse dos cabeçalhos de diagnóstico;
- `lib/http/service-urls.server.ts` — resolve os serviços por `BACKEND_API_URL` e `PIPELINE_API_URL`;
- `features/analytics/municipal-overview/api.ts` e `features/analytics/municipal-overview/api.test.ts` — alinham o caminho municipal ao contrato;
- `features/analytics/commitments/commitments.test.ts` — mantém a expectativa da listagem alinhada ao endpoint canônico de empenhos;
- rotas locais em `app/api/analytics/tce/` e serviços em `features/analytics/` — encaminham fornecedores, empenhos, despesas legadas e comparações aos endpoints de Analytics do backend;
- `docs/branch-updates/refactor-analytic-dashboard.md` — registra esta entrega.

### Comportamento esperado

Ao carregar Visão Geral, o navegador chama a rota Next `/api/pipeline/tce/overview` e o servidor consulta o pipeline configurado. As demais páginas Analytics TCE chamam rotas locais `/api/analytics/tce/...`, que encaminham ao backend configurado. Tokens continuam em cookies httpOnly e o navegador não recebe uma resposta analítica privada reutilizada entre sessões.

### Validações e limitações

Não foram executados lint, TypeScript, testes, build nem chamadas aos serviços nesta alteração. A validação do comportamento real depende das URLs e credenciais definidas no ambiente de execução.

### Como demonstrar

1. Configurar `BACKEND_API_URL` e `PIPELINE_API_URL` no ambiente local sem expor esses valores no navegador.
2. Abrir a Visão Geral e observar no painel de rede a chamada local `/api/pipeline/tce/overview`; no log do servidor, confirmar que o cliente `pipelineApi` usa o pipeline.
3. Abrir fornecedores, despesas empenhadas, comparação e panorama municipal; confirmar que as chamadas locais `/api/analytics/tce/...` são encaminhadas ao backend.
4. Verificar as respostas do backend para `X-Request-ID` e `X-Cache` e confirmar `Cache-Control: private, no-store` nas respostas locais.

## 29 de outubro de 2026 — Compatibilidade do campo de ordenação de despesas

### Contexto e problema

As listagens de empenhos e de despesas por fornecedor enviavam `sort_by=final_value` para o backend. O contrato aceita `net_value`, então as telas recebiam HTTP 422 ao consultar despesas com a ordenação padrão por valor final.

### Solução e decisões técnicas

Mantive `final_value` como nome usado pela interface e converti o campo para `net_value` ao serializar as requisições das duas listagens. A leitura de filtros também reconhece `net_value` e o converte ao nome interno da interface, preservando URLs existentes e evitando expor o enum de transporte aos componentes.

### Arquivos afetados

- `features/analytics/commitments/query.ts` — converte a ordenação da listagem geral;
- `features/analytics/suppliers/commitments-query.ts` — converte a ordenação das despesas do fornecedor;
- `features/analytics/commitments/commitments.test.ts` e `features/analytics/suppliers/supplier-commitments.test.ts` — atualizam as expectativas de query para o contrato backend;
- `docs/branch-updates/refactor-analytic-dashboard.md` — registra a correção.

### Comportamento esperado

As duas listagens enviam `sort_by=net_value` ao backend e continuam exibindo a coluna e o controle de ordenação como “Valor final”. Filtros vindos de URLs com `sort_by=net_value` são normalizados para o campo interno `final_value`.

### Validações e limitações

Não foram executados testes, lint, TypeScript ou build. O erro foi confirmado pelo enum retornado na resposta do backend, que inclui `net_value` e rejeita `final_value`.

### Como demonstrar

Abrir `/analitico/despesas` e a aba de despesas de um fornecedor; confirmar que as consultas levam `sort_by=net_value` e que as listas carregam sem o erro de enum.

## 29 de outubro de 2026 — Corrigir enum de ordenacao encaminhado ao Pipeline

### Contexto e problema

A tela envia `sort_by=net_value`, conforme o contrato do backend NestJS. O adaptador Axios do backend repassa esse mesmo valor ao endpoint FastAPI de despesas, cujo enum aceita `final_value`. O Pipeline responde HTTP 422 (`INVALID_SORT_FIELD`). A tela lia apenas erros no topo do JSON e apresentava uma mensagem generica de indisponibilidade sob o titulo de periodo invalido.

### Solucao e decisoes tecnicas

Na tela de despesas, passei a extrair `error.code` e `error.message` do envelope upstream. O estado de erro agora identifica `INVALID_SORT_FIELD` como erro de ordenacao e reserva o titulo de periodo invalido para codigos de data. A traducao `net_value` -> `final_value` foi implementada no adaptador NestJS para listagens de empenhos, fornecedores e despesas por fornecedor; a entrada da API continua usando `net_value`.

### Arquivos afetados

- `features/analytics/pages/expenses.tsx` — extrai os campos do envelope padronizado;
- `features/analytics/commitments/error-state.ts` — diferencia erros de ordenacao e data;
- `backend/src/infra/analytics/axios-tce-pipeline.repository.ts` — converte o enum aceito pelo NestJS ao enum upstream do Pipeline;
- `docs/branch-updates/refactor-analytic-dashboard.md` — registra a causa confirmada e a correcao local.

### Comportamento esperado

Antes da correcao upstream, um 422 mostra o codigo e a mensagem reais em vez de atribuir a falha a datas ou indisponibilidade. Depois da traducao no NestJS, o endpoint recebe `net_value`, o Pipeline recebe `final_value`, e a listagem carrega normalmente.

### Validacoes e limitacoes

`git diff --check` passou. Testes, lint, TypeScript e build nao foram executados. A alteracao no backend foi aplicada com autorizacao do sandbox.

### Como demonstrar

Abrir `/analitico/despesas` e confirmar que a listagem retorna os empenhos. Se ocorrer outro 422 por ordenacao, a tela agora mostra o codigo e a mensagem reais da API.

## 30 de outubro de 2026 — Ordenacao da listagem de fornecedores

### Contexto e problema

A listagem de empenhos ja envia `sort_by=net_value`, mas a listagem geral de fornecedores usava um serializador independente que ainda enviava `final_value`. O NestJS rejeitava a requisicao antes de encaminha-la ao Pipeline, cuja traducao upstream ja foi aplicada no backend.

### Solucao e decisoes tecnicas

A serializacao de fornecedores converte os campos internos para o contrato NestJS: `final_value` para `net_value`, `expenses_count` para `commitments_count`, `first_expense` para `first_commitment` e `last_expense` para `last_commitment`. A leitura dos filtros converte esses nomes de volta para os campos internos, preservando o controle de ordenacao e URLs existentes.

### Arquivos afetados

- `features/analytics/suppliers/query.ts` — adapta o campo de ordenacao na listagem de fornecedores;
- `features/analytics/suppliers/suppliers.test.ts` — atualiza a expectativa existente para o contrato HTTP;
- `backend/src/infra/analytics/axios-tce-pipeline.repository.ts` — mapeia os enums de fornecedor entre NestJS e Pipeline;
- `docs/branch-updates/refactor-analytic-dashboard.md` — registra a correcao.

### Comportamento esperado

A listagem envia `sort_by=net_value` ao NestJS. O adaptador backend converte os nomes aceitos pelo NestJS para os enums correspondentes do Pipeline, e a lista carrega sem erro de enum.

### Validacoes e limitacoes

`git diff --check` executado. Testes, lint, TypeScript e build nao foram executados.

### Como demonstrar

Abrir a pagina de fornecedores, confirmar `sort_by=net_value` na requisicao local e verificar que a lista carrega.
