# Atualizações da branch fix-opportunities

## 2026-11-23 — Sidebar e editais compatíveis

**Contexto:** A área empresarial `/oportunidades/compativeis` usa recomendações paginadas do Backend e a sidebar própria de oportunidades. O componente de salvar já atende outras listagens e os detalhes.

**Problema:** A sidebar mostrava Agenda; os cards de recomendações não ofereciam salvamento nem acesso direto ao detalhe interno, e o carregamento inicial não tinha skeleton.

**Solução:** Agenda foi removida apenas da lista de itens da sidebar. Os cards passaram a exibir metadados opcionais do snapshot (órgão, modalidade, valor, prazo e localização), destaque para prazo nas próximas 72 horas, ação compartilhada de salvar e botão Abrir detalhes. O estado inicial usa skeleton e a lista vazia oferece nova consulta. O botão de salvar atualiza o cache de IDs imediatamente, restaura o valor anterior quando a operação falha e atualiza as consultas após a resposta.

**Decisões técnicas:** A navegação interna usa o identificador externo do edital na rota `/oportunidades/edital/[...externalId]`, já usada pela listagem pública. O salvamento usa o `procurement_id` do Backend. O serviço existente faz POST em `/api/opportunities/pncp/{identificador}/save` sem corpo; a remoção usa DELETE em `/api/opportunities/opportunities/{procurementId}/save`. A consulta de salvos é `GET /api/opportunities/opportunities/saved?status=ACTIVE`. Nenhum contrato novo foi criado. A rota e a visualização de Agenda permanecem disponíveis; a busca rápida também mantém seu atalho.

**Arquivos afetados:** `features/opportunities/components/opportunity-sidebar.tsx`, `features/opportunities/components/save-opportunity-button.tsx`, `features/opportunities/matching-page.tsx`, `features/opportunities/opportunities-api.ts` e este documento.

**Comportamento esperado:** A sidebar de oportunidades mostra Calendário e Kanban sem Agenda. Cada recomendação permite abrir o detalhe interno e salvar ou remover da carteira, com ícone, feedback e estado sincronizado com a tela de detalhes. Os metadados só aparecem quando o Backend os envia.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint dos arquivos alterados, `npm.cmd run lint`, `npm.cmd run build` e `git diff --check` passaram. O lint completo registrou três warnings preexistentes fora dos arquivos alterados (`components/charts/y-axis.tsx` e `features/opportunities/portfolio-page.tsx`). A navegação e o salvamento com Backend autenticado não foram testados ao vivo.

**Limitações e demonstração:** O snapshot de recomendações pode omitir os metadados opcionais. Para demonstrar, entrar com uma empresa autorizada, abrir `/oportunidades/compativeis`, salvar um item e abrir seu detalhe. Verificar também o estado vazio e a navegação para a próxima página com uma conta adequada.


## 2026-11-23 — Ações do card compatível

**Contexto:** Após a atualização visual de `/oportunidades/compativeis`, cada recomendação passou a mostrar três ações.

**Problema:** O botão de salvar no card não atende à navegação desejada para essa lista.

**Solução:** Removido o botão de salvar dos cards. Permanecem “Abrir detalhes” e o link para a publicação oficial no PNCP. A alteração anterior no componente compartilhado de salvamento foi revertida, pois não é mais necessária para esta lista.

**Decisões técnicas:** O salvamento nas demais telas e seus contratos de API permanecem como estavam antes da atualização desta branch. A lista continua usando o mesmo contrato de recomendações e a mesma paginação.

**Arquivos afetados:** `features/opportunities/matching-page.tsx`, `features/opportunities/components/save-opportunity-button.tsx` e este registro.

**Comportamento esperado:** Cada edital compatível oferece apenas o acesso ao detalhe interno e à publicação oficial; o detalhe continua com sua ação de salvar já existente.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint do componente alterado e `git diff --check` passaram. O build havia passado antes desta remoção pontual; não foi repetido após ela.

**Limitações e demonstração:** Abrir `/oportunidades/compativeis` com uma conta que tenha recomendações e conferir as duas ações do card. A verificação visual autenticada depende de um Backend disponível.


## 2026-11-23 — Valores sigilosos em editais e itens

**Contexto:** A listagem pública de editais, a lista de recomendações compatíveis e a tabela de itens do detalhe mostram valores estimados publicados pelo PNCP ou incluídos no snapshot da recomendação.

**Problema:** Valor `0` aparecia como moeda ou “Não informado”, e `null` aparecia como “Não informado” ou ocultava o campo. Para o usuário, esses casos devem aparecer como “Sigiloso”.

**Solução:** Um formatador de valores estimados apresenta “Sigiloso” para `0` e `null`; valores positivos ou negativos finitos continuam em reais e textos inválidos continuam como “Não informado”. A mesma apresentação é usada nos cards da lista pública, nos cards compatíveis e nas colunas e no painel de detalhes dos itens.

**Decisões técnicas:** A mudança é somente de apresentação; nenhum valor de API, filtro ou cálculo é modificado. O campo do card compatível permanece visível mesmo quando o snapshot omite o valor, exibindo “Sigiloso”.

**Arquivos afetados:** `features/editais/format-estimated-value.ts`, `features/editais/format-estimated-value.test.ts`, `features/editais/edital-card.tsx`, `features/editais/edital-detalhe.tsx`, `features/opportunities/matching-page.tsx` e este registro.

**Comportamento esperado:** Editais e itens com valor estimado nulo ou zero exibem “Sigiloso”; valores publicados maiores que zero continuam formatados em reais.

**Validações executadas:** dois testes de formatação, lint dos cinco arquivos envolvidos, `node node_modules/typescript/bin/tsc --noEmit`, `npm.cmd run build` e `git diff --check` passaram. Não houve verificação visual autenticada com dados reais.

**Limitações e demonstração:** Conferir um edital da listagem pública com valor zero, uma recomendação com valor nulo e itens com valores nulos ou zero no detalhe. A confirmação visual com dados reais depende de resposta correspondente da API.


## 2026-11-23 — Valor nulo na listagem de editais

**Contexto:** A apresentação anterior mostrava “Sigiloso” para `null` e `0` em editais e itens.

**Problema:** Na listagem de editais, valor estimado `null` significa que o valor não foi informado e precisa de rótulo distinto de valor zero.

**Solução:** Os cards da listagem pública e de editais compatíveis agora mostram “Não informado” para `null` ou campo ausente. Valor `0` continua como “Sigiloso”. A tabela e o painel de itens preservam a regra anterior.

**Decisões técnicas:** O formatador recebe um rótulo específico para valores nulos nos cards de edital. Não altera valores, filtros ou respostas da API.

**Arquivos afetados:** `features/editais/format-estimated-value.ts`, `features/editais/format-estimated-value.test.ts`, `features/editais/edital-card.tsx`, `features/opportunities/matching-page.tsx` e este registro.

**Comportamento esperado:** Editais sem valor estimado exibem “Não informado”; editais com valor zero exibem “Sigiloso”.

**Validações executadas:** três testes de formatação, lint dos quatro arquivos alterados, `node node_modules/typescript/bin/tsc --noEmit` e `git diff --check` passaram. O build não foi repetido após este ajuste de rótulo.

**Limitações e demonstração:** Abrir ambas as listagens com editais de valor nulo e zero. A confirmação visual depende de registros com esses casos.


## 2026-11-23 — Resumo de acesso na sidebar para assinantes

**Contexto:** A sidebar de `/oportunidades` exibe um cartão “Acesso a oportunidades” com plano, status e permissões da empresa.

**Problema:** O cartão continua ocupando espaço para quem já tem plano pago ativo.

**Solução:** O cartão deixa de ser renderizado quando o acesso autenticado retorna plano `INDIVIDUAL` ou `TEAMS` e assinatura `ACTIVE`. Os estados de visitante, carregamento, falha de consulta e assinatura não ativa continuam com o feedback existente.

**Decisões técnicas:** A condição usa o DTO já obtido de `/api/opportunities/access`; não infere pagamento por botão, rota ou dado local e não modifica as regras de autorização. O estado de feature Oportunidades permanece tratado pelo fluxo de acesso existente.

**Arquivos afetados:** `features/opportunities/components/opportunity-access-summary.tsx`, `features/opportunities/access-policy.ts`, `features/opportunities/access-policy.test.ts` e este registro.

**Comportamento esperado:** Um assinante ativo não vê o cartão na sidebar expandida ou recolhida. Um usuário sem plano ativo ainda vê as orientações e estados de erro existentes.

**Validações executadas:** seis testes de política de acesso, lint dos três arquivos envolvidos, `node node_modules/typescript/bin/tsc --noEmit`, `npm.cmd run build` e `git diff --check` passaram. A verificação visual com sessões pagas e gratuitas não foi realizada.

**Limitações e demonstração:** Abrir `/oportunidades` com conta de plano ativo e depois com conta sem assinatura ativa; a verificação visual depende de sessões autenticadas desses dois estados.

