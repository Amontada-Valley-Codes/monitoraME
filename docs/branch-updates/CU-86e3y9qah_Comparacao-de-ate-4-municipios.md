# Atualizações da branch `CU-86e3y9qah_Comparacao-de-ate-4-municipios`

## 13 de novembro de 2026 — Comparação de até 4 municípios

### Contexto e problema

A tela `/analytics/comparacao` comparava dois recortes (`left`/`right`) por município e período, com os modos Períodos, Municípios e Misto. O pipeline removeu essa rota: `POST /pipeline/tce/comparisons` passou a responder 405, e a tela quebrou em todos os ambientes.

O contrato novo, definido pelo time do pipeline, compara de 2 a 4 municípios (código TCE) **no mesmo período**. A comparação de períodos diferentes saiu do produto. O backend foi migrado na branch `feat-tce-municipalities-comparison`, com a rota `GET /analytics/tce/comparisons`.

### Solução e decisões técnicas

- **Consulta:** `GET /api/analytics/tce/comparisons?codigo_municipio_tce=057&codigo_municipio_tce=010&data_inicial=2025-01-01&data_final=2025-12-31`. O `commitmentsHttp` repete a chave para cada município (`paramsSerializer: { indexes: null }`), e o BFF repassa a query ao backend com `proxyAnalyticsGet`. O proxy POST, que ficou sem uso, foi removido.
- **Formulário:** municípios escolhidos em lista (2 a 4, sem repetir), com o catálogo TCE já usado na página do município (`TCE_MUNICIPALITIES`). O usuário escolhe um exercício, e `comparisonExerciseFilters` converte o ano em `AAAA-01-01` a `AAAA-12-31`. Os filtros avançados (porte, origem e elemento) saíram, porque o contrato novo não os aceita.
- **Validação no cliente:** `comparisonQuerySchema` reproduz as regras do backend (2 a 4 códigos de 3 dígitos, distintos, e `data_inicial <= data_final`), para não chamar a API com uma consulta que seria rejeitada.
- **Cores por posição:** cada município recebe uma cor fixa pela ordem de seleção (`--chart-1` a `--chart-4`). A mesma cor aparece no resumo, nos indicadores e nos gráficos.
- **Resultados para N municípios:**
  - resumo por município;
  - indicadores com o maior valor destacado e a "diferença entre maior e menor";
  - evolução mensal com uma linha por município (competência ausente vira lacuna, não zero);
  - pizzas de porte e região por município;
  - barras por elemento de despesa.
  - Os nomes dos elementos vêm de `municipios[].overview.elementos_despesa`, porque `comparacao.elementos_despesa` traz só o código.

### Arquivos afetados

- `features/analytics/comparison/types.ts` — tipos da consulta e da resposta novas;
- `features/analytics/comparison/schema.ts` — validação da consulta e limites de 2 a 4;
- `features/analytics/comparison/api.ts` — `fetchComparison` via `GET`;
- `features/analytics/comparison/model.ts` — consulta, séries por município, evolução mensal, maior valor e resumo;
- `features/analytics/comparison/results.tsx` — resultados para N municípios;
- `features/analytics/comparison/comparison.test.tsx` — testes do contrato novo;
- `features/analytics/pages/compare.tsx` — seleção de municípios e exercício;
- `app/api/analytics/tce/comparisons/route.ts` e `app/api/analytics/tce/_proxy.ts` — BFF em `GET`;
- `docs/branch-updates/CU-86e3y9qah_Comparacao-de-ate-4-municipios.md` — este registro.

### Comportamento esperado

1. A tela abre com Fortaleza e Sobral selecionados e o exercício 2025.
2. "Adicionar município" lista o catálogo TCE; municípios já escolhidos aparecem marcados e desabilitados. Com 4 municípios, o botão fica desabilitado.
3. Com menos de 2 municípios, o botão "Comparar municípios" fica desabilitado e aparece um aviso.
4. O resultado mostra um bloco por município, na ordem escolhida.

### Validações executadas

- `npx vitest run`: 35 arquivos e 260 testes passaram, incluindo os 14 da comparação;
- `npx tsc --noEmit -p .`: sem erros;
- `npx eslint` nos arquivos alterados: sem erros;
- renderização de `ComparisonResults` no servidor com uma resposta real do pipeline (Alto Santo, Aquiraz e Abaiara, 2025), em teste temporário: todas as seções montaram.

### Limitações e pendências

- Depende do backend com `GET /analytics/tce/comparisons` publicado; até lá, a tela recebe 404 do backend publicado.
- Fluxo completo no navegador (login, seleção e resposta do backend) não exercitado nesta branch, porque a rota nova do backend ainda não foi publicada.
- Uma consulta com 3 municípios sem cache levou cerca de 22 s no pipeline; com 4, pode se aproximar do limite de 35 s do BFF. O cache do backend reduz as consultas repetidas.
