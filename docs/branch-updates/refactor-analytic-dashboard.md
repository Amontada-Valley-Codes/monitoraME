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
