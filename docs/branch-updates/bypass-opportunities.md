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

## 2026-11-11 — Listagem pública de editais do PNCP com carregamento infinito

### Contexto e problema

A rota `/oportunidades` ainda apresentava fixtures locais de demonstração, enquanto o Backend oferece a consulta pública `GET /editais`. Isso impedia explorar registros sincronizados e não atendia à paginação numérica.

### Solução e decisões técnicas

- A página principal consulta same-origin `/api/editais`. O Route Handler encaminha a consulta para `${BACKEND_API_URL}/editais` no servidor, sem Bearer e sem chamar a rota interna `/pncp/editais`; assim a URL privada não precisa estar exposta ao navegador.
- Serviço tipado valida a paginação e os filtros permitidos (busca, ano de publicação e ano da compra), e preserva status HTTP e `X-Request-ID` nos erros.
- TanStack Query, já instalado no app, mantém as páginas, cancela consultas obsoletas ao trocar filtros e mantém os itens existentes quando uma página posterior falha. IDs duplicados são removidos sem reordenar dados.
- A ação explícita “Atualizar” força somente a primeira página com `X-Refresh-Force: true`; a sequência carregada é reiniciada com essa resposta.
- Cards tratam valores ausentes, formatam datas para `America/Fortaleza`, indicam itens/anexos e só mostram link oficial HTTPS quando disponível. Não há envio de propostas.

### Arquivos afetados

- `app/oportunidades/page.tsx` aponta para a listagem pública.\n- `app/api/editais/route.ts` encaminha no servidor somente os parâmetros permitidos e repassa status e `X-Request-ID`.
- `features/editais/types.ts`, `api/listarEditais.ts`, `use-editais-infinitos.ts`, `use-intersection-observer.ts`, `editais-lista.tsx`, `editais-filtros.tsx` e `edital-card.tsx` implementam contrato, consulta, paginação e apresentação.
- `docs/branch-updates/bypass-opportunities.md` registra a atualização da branch.

### Comportamento esperado e demonstração

Abra `/oportunidades` com `BACKEND_API_URL` configurada para o Backend (o helper existente usa `http://localhost:3333` como fallback local). A página carrega 20 registros; a sentinela a cerca de 300 px do fim consulta as próximas páginas, com “Carregar mais” como alternativa acessível. Busca aplica debounce de 400 ms. Filtros reiniciam a consulta; “Atualizar” força apenas a leitura da página 1. Loading, vazio, erro inicial, erro de página posterior e fim da lista aparecem em estados distintos.

### Validações e limitações

- `npx.cmd tsc --noEmit` passou.
- `npx.cmd eslint app/oportunidades/page.tsx features/editais` passou.\n- Não houve consulta ao Backend nem inspeção do Swagger em execução. A demonstração depende da variável de ambiente e da API disponível.
## 2026-11-11 — Proxy server-side para listagem de editais

### Contexto e problema

A tela tentou ler `BACKEND_API_URL` no bundle do navegador e falhou porque essa variável é server-only, conforme a configuração existente do frontend.

### Solução e decisões técnicas

- O serviço do navegador chama same-origin `/api/editais`.
- O Route Handler usa `getBackendApiUrl()` no servidor, encaminha exclusivamente `pagina`, `tamanho_pagina`, `busca`, `ano_publicacao` e `ano_compra`, preserva `X-Refresh-Force: true` quando solicitado e repassa status, `X-Request-ID` e `X-Cache`.
- A URL do Backend não é exposta ao cliente. Falha de conexão upstream retorna HTTP 503 e `Cache-Control: private, no-store`.

### Arquivos afetados

- `app/api/editais/route.ts` adiciona o proxy same-origin.
- `features/editais/api/listarEditais.ts` consulta `/api/editais`.
- `docs/branch-updates/bypass-opportunities.md` registra a correção.

### Comportamento esperado e demonstração

Com `BACKEND_API_URL` configurada no servidor (ou o fallback local existente), abra `/oportunidades`. O navegador consulta `/api/editais`; o proxy fala com `${BACKEND_API_URL}/editais` e mantém a ação de atualização forçada.

### Validações e limitações

- `npx.cmd tsc --noEmit` passou.
- `npx.cmd eslint app/api/editais/route.ts app/oportunidades/page.tsx features/editais` passou.
- Não foi feita consulta à API Backend durante esta correção.
## 2026-11-11 — Navegação pública para detalhes do edital

### Contexto e problema

Os cards da listagem pública precisavam abrir detalhes do edital no MonitoraME. A rota `/oportunidades/[id]` existente pertence ao fluxo autenticado de matching, portanto não podia servir como destino de uma consulta pública PNCP.

### Solução e decisões técnicas

- O botão de cada card agora é “Ver detalhes” e navega a `/oportunidades/edital/{external_id}`.
- Foi criada a rota catch-all pública `/oportunidades/edital/[...externalId]`, capaz de reconstruir identificadores com `/` como segmento, preservando a rota de matching existente.
- O detalhe usa React Query para consultar o Backend pelo proxy same-origin `/api/editais/{external_id}`. O proxy catch-all mantém a URL do Backend no servidor, repassa erros/status e `X-Request-ID`, e impede segmentos vazios ou `..`.
- A página apresenta objeto, órgão/unidade, situações, datas, ano, origem e disponibilidade de itens/anexos; o link oficial é exibido no detalhe apenas quando houver URL HTTPS. Participação e propostas continuam na plataforma oficial.

### Arquivos afetados

- `features/editais/edital-card.tsx`: botão interno “Ver detalhes”.
- `app/oportunidades/edital/[...externalId]/page.tsx` e `features/editais/edital-detalhe.tsx`: rota e tela de detalhe público.
- `app/api/editais/[...externalId]/route.ts`: proxy server-side para detalhe e futuras rotas de consulta por sufixo.
- `docs/branch-updates/bypass-opportunities.md`: histórico cumulativo da branch.

### Comportamento esperado e demonstração

Na listagem, acione “Ver detalhes” em um card. A rota pública mostra skeleton durante a consulta e trata edital não encontrado e indisponibilidade com mensagens próprias. “Voltar aos editais” retorna à listagem. Quando a API fornece `url_oficial` HTTPS, a página inclui “Abrir publicação oficial no PNCP”.

### Validações e limitações

- `npx.cmd tsc --noEmit` passou.
- ESLint direcionado passou sem erros após remover uma variável obsoleta (a primeira execução apontou apenas esse aviso).
- Não foi feita chamada ao Backend para validar um ID real ou resposta 404. Itens, anexos e histórico aparecem como indicadores de disponibilidade; suas consultas próprias não foram incluídas nesta tela.## 2026-11-11 — Limite de duas linhas para títulos de editais

### Contexto e problema

Títulos extensos nos cards da listagem pública ocupavam espaço excessivo e dificultavam a leitura dos demais dados.

### Solução e decisões técnicas

- Reduzido de três para duas linhas o limite visual do título nos cards; maiúsculas e dica com o título integral permanecem.

### Arquivos afetados

- `features/editais/edital-card.tsx`
- `docs/branch-updates/bypass-opportunities.md`

### Comportamento esperado e demonstração

Na listagem pública, títulos longos são exibidos em no máximo duas linhas.

### Validações e limitações

- Não foram executados lint, TypeScript, testes ou build.
## 2026-11-11 — Completar campos do detalhe público de edital

### Contexto e problema

O contrato real do detalhe PNCP usa nomes distintos do resumo simplificado para órgão e unidade. Também pode retornar data de publicação em `dados_semanticos`, e ano de compra pode estar ausente no campo direto, embora esteja no identificador do edital.

### Solução e decisões técnicas

- A tela agora usa `razaoSocial`, `nomeUnidade` e `codigoUnidade` como alternativas aos campos simplificados existentes.
- A data de publicação usa `dados_semanticos.data_publicacao.valor` quando `data_publicacao` é nula.
- O ano usa o ano presente no identificador PNCP quando `ano_compra` não foi enviado.
- Os campos opcionais foram adicionados ao tipo compartilhado do edital.

### Arquivos afetados

- `features/editais/types.ts`
- `features/editais/edital-detalhe.tsx`
- `docs/branch-updates/bypass-opportunities.md`

### Comportamento esperado e demonstração

Para o identificador `12261228000114-1-000064/2024`, o detalhe apresenta órgão, unidade, código da unidade, data de publicação e ano 2024 conforme os campos disponíveis na resposta.

### Validações e limitações

- TypeScript e testes não foram executados nesta alteração.
- Não foi feita uma nova chamada à API; a demonstração esperada usa o JSON fornecido na solicitação.
## 2026-11-11 — Busca por voz na listagem pública de editais

### Contexto e problema

A barra de pesquisa da listagem pública de editais não oferecia mais o botão de busca por voz, embora o projeto já tivesse suporte de transcrição pelo navegador.

### Solução e decisões técnicas

- Reintegrado o botão de microfone na barra pública, reutilizando `useSpeechTranscription` e limitando a transcrição ao mesmo máximo de 200 caracteres da busca.
- O botão informa o estado de escuta, desativa quando o navegador não suporta reconhecimento de voz e mostra erros de permissão/reconhecimento.

### Arquivos afetados

- `features/editais/editais-filtros.tsx`
- `docs/branch-updates/bypass-opportunities.md`

### Comportamento esperado e demonstração

Na página pública de editais, acione “Buscar por voz”, permita o microfone e dite termos; a transcrição alimenta a busca. Acione novamente para parar.

### Validações e limitações

- Não foram executados lint, TypeScript, testes ou build.
- O reconhecimento depende do suporte e das permissões do navegador.
## 2026-11-11 — Reorganização do header de oportunidades

### Contexto e problema

A tela `/oportunidades` mantinha busca e filtros em uma faixa horizontal rolável, e os cards ficavam próximos demais para a leitura solicitada.

### Solução e decisões técnicas

- Busca, filtro e cenário de demonstração foram organizados em um header responsivo, em uma linha em telas médias e maiores e empilhados em telas estreitas.
- Reduzida a altura dos controles e o tamanho dos botões de ícone sem remover a área de toque acessível.
- Aumentado para 2rem o espaço vertical entre os cards de oportunidade.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx`
- `features/opportunities/app.tsx`
- `docs/branch-updates/bypass-opportunities.md`

### Comportamento esperado e demonstração

Abra `/oportunidades` em desktop e mobile: a busca e filtros aparecem no header sem rolagem horizontal; a listagem separa os cards por 2rem.

### Validações e limitações

- TypeScript, testes, detector visual e screenshots ainda não foram executados.
## 2026-11-11 — Cards públicos de editais alinhados à referência visual

### Contexto e problema

Os cards públicos exibiam campos técnicos de modo disperso e a tela de oportunidades tem conteúdo de matching que não pertence à consulta pública de editais.

### Solução e decisões técnicas

- Reorganizado o card com órgão/localidade/modalidade no cabeçalho, objeto e descrição no corpo, dados factuais em faixa e ação “Ver detalhes” no rodapé.
- Incluídos valor estimado quando disponível, encerramento, publicação e ano da compra; campos sem dado permanecem explicitamente como não informados.
- Mantidos somente situação oficial/derivada e disponibilidade de itens/anexos. Não há compatibilidade, score ou motivos de matching.
- Tipos opcionais refletem os campos adicionais efetivamente presentes no detalhe PNCP.

### Arquivos afetados

- `features/editais/edital-card.tsx`
- `features/editais/types.ts`
- `docs/branch-updates/bypass-opportunities.md`

### Comportamento esperado e demonstração

Na listagem pública, os cards seguem a hierarquia da referência sem importar os textos de matching; dados ausentes não são fabricados.

### Validações e limitações

- TypeScript e detector visual ainda não foram executados.
- A listagem pode não fornecer valor estimado ou informação complementar; nesses casos, o card usa fallback sem simular valor.