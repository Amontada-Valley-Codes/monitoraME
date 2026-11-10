# Atualizações da branch `fix-dashboard`

## 2026-11-05 — Visão Geral analítica: destino de recursos

- **Contexto:** a rota pública `/analitico` consulta `/api/pipeline/tce/overview`, que valida a resposta do Pipeline antes de exibir os indicadores de Micro Empresas.
- **Problema:** no payload fornecido para 2025, `destino_recursos[2].destino` veio como `NAO_IDENTIFICADA`. O schema só aceitava `ORIGEM_NAO_IDENTIFICADA`, então a validação retornava `INVALID_RESPONSE` e a rota respondia 502.
- **Solução e decisão técnica:** aceitar `NAO_IDENTIFICADA` como alias de entrada e normalizá-lo para `ORIGEM_NAO_IDENTIFICADA`. Os demais valores continuam sujeitos à validação; valores monetários e percentuais não são recalculados.
- **Arquivos afetados:** `features/analytics/pipeline/types.ts`, `features/analytics/pipeline/view-model.test.ts` e este documento.
- **Comportamento esperado:** o payload com o alias é aceito e a categoria aparece como “Origem não identificada” na Visão Geral.
- **Validações executadas:** teste focado do schema e view model passou (2 testes); `npx.cmd tsc --noEmit`, lint dos arquivos alterados, `npm.cmd run build` e `git diff --check` passaram. Não houve validação na API implantada nem no navegador.
- **Como demonstrar:** abrir `/analitico` com o período de 2025 e confirmar o carregamento dos indicadores e da categoria “Origem não identificada” no destino dos recursos.

## 2026-11-05 — Ajuste temporário do KPI estadual de fornecedores no Ceará

- **Contexto:** a resposta estadual do Pipeline para 2025 informa `percentual_compras_fornecedores_locais: 0` em `kpis`, mas `destino_recursos` informa `NO_CEARA: 97.4747639176812`.
- **Problema:** a Visão Geral exibia 0% no cartão “Percentual de compras com fornecedores no Ceará”, em desacordo com a distribuição de destinos da mesma resposta.
- **Solução e decisão técnica:** a rota pública `/api/pipeline/tce/overview` substitui temporariamente o KPI zerado pelo percentual da categoria `NO_CEARA` quando o recorte é estadual. A correção é aplicada após a leitura do cache, inclusive para respostas já armazenadas. KPIs não zerados e recortes municipais são preservados. Nenhum percentual é calculado no frontend.
- **Arquivos afetados:** `app/api/pipeline/tce/overview/route.ts`, `features/analytics/pipeline/state-local-percentage.ts`, `features/analytics/pipeline/state-local-percentage.test.ts` e este documento.
- **Comportamento esperado:** para o payload de 2025 fornecido, o KPI retornado pela rota e exibido no cartão será `97.4747639176812%`.
- **Validações executadas:** 5 testes focados passaram; `npx.cmd tsc --noEmit`, lint dos arquivos alterados, `git diff --check` e `npm.cmd run build` passaram. API implantada e navegador não verificados.
- **Limitação:** é uma compatibilização temporária da resposta pública; o campo autoritativo do Pipeline permanece zerado até correção na origem.
- **Como demonstrar:** consultar `/api/pipeline/tce/overview?data_inicial=2025-01-01&data_final=2025-12-31` e abrir `/analitico` no mesmo período; conferir o KPI e a fatia `NO_CEARA`.

## 2026-11-05 — Seletor de exercício sem card

- **Contexto:** o seletor de exercício da Visão Geral aparece na faixa de período e origem dos dados.
- **Problema:** o card externo e a label visível “Exercício de referência” ocupavam espaço desnecessário.
- **Solução e decisão técnica:** removidos o card e a label visível, mantendo o select, o ícone, as opções e o nome acessível “Selecionar exercício”.
- **Arquivos afetados:** `features/analytics/components/overview-filters.tsx` e este documento.
- **Comportamento esperado:** o usuário escolhe o exercício diretamente pelo select, sem o card e sem a label acima dele.
- **Validações executadas:** lint do componente, `npx.cmd tsc --noEmit`, `git diff --check` e `npm.cmd run build` passaram; navegador não verificado.
- **Limitação:** não houve inspeção visual em navegador nesta alteração.
- **Como demonstrar:** abrir `/analitico`, localizar o select de ano na faixa de proveniência e alternar o exercício.

## 2026-11-05 — Elementos de despesa em largura total sem ranking municipal

- **Contexto:** a Visão Geral organiza “Elementos de despesas” e o ranking municipal em duas colunas. O ranking pode vir vazio na resposta do Pipeline.
- **Problema:** o ranking vazio não é renderizado, mas a grade conserva sua segunda coluna e deixa uma área em branco.
- **Solução e decisão técnica:** a grade secundária passa a ter uma coluna quando `municipalityRanking` está vazio; o gráfico de elementos de despesa ocupa toda a largura. Quando há ranking, permanecem as duas colunas existentes. Não foram alterados contratos ou componentes do gráfico.
- **Arquivos afetados:** `features/analytics/pages/dashboard.tsx`, `app/globals.css` e este documento.
- **Comportamento esperado:** sem ranking, o gráfico ocupa toda a faixa horizontal; com ranking, os dois painéis continuam lado a lado nas larguras apropriadas.
- **Validações executadas:** lint do dashboard, `npx.cmd tsc --noEmit`, `git diff --check` e `npm.cmd run build` passaram. Não houve inspeção visual em navegador.
- **Como demonstrar:** abrir `/analitico` com um exercício sem ranking municipal e conferir o gráfico em largura total; usar uma resposta com ranking para conferir o layout de duas colunas.

## 2026-11-05 — Rolagem e texto do seletor municipal

- **Contexto:** `/analitico/municipios` usa o seletor de municípios do TCE, compartilhado com as páginas de despesas e fornecedores. A lista é exibida em um popover com rolagem própria.
- **Problema:** a roda do mouse não rolava a lista, e o botão mostrava “Todos os municípios” quando não havia seleção.
- **Solução e decisão técnica:** marcar a lista como região de scroll nativo para o Lenis não capturar a roda do mouse. O texto do botão vazio passa a ser “Selecione um município”; a opção para limpar seleção e a busca permanecem disponíveis.
- **Arquivos afetados:** `features/analytics/components/tce-municipality-select.tsx` e este documento.
- **Comportamento esperado:** a roda do mouse percorre a lista aberta, e o seletor sem valor mostra “Selecione um município”.
- **Validações executadas:** lint do componente, `npx.cmd tsc --noEmit`, `git diff --check` e `npm.cmd run build` passaram. Interação no navegador não verificada.
- **Limitação:** o comportamento da roda ainda precisa de conferência em navegador.
- **Como demonstrar:** abrir `/analitico/municipios`, conferir o texto inicial e rolar a lista aberta com a roda do mouse.
