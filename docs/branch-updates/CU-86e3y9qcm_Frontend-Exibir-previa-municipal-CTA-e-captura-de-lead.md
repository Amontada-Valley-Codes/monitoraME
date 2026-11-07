# Atualizações da branch `CU-86e3y9qcm_Frontend-Exibir-previa-municipal-CTA-e-captura-de-lead`

## 5 de novembro de 2026 — Prévia pública do município na landing page

### Contexto e problema

Na landing page, o botão "Ver dados do município" levava direto para `/analitico/municipios`. Ali, o visitante sem conta só encontrava o formulário de captura de lead, sem ver nenhum dado antes de se cadastrar. A tarefa do ClickUp #86e3y9qcm pede uma prévia útil do município, aberta sem autenticação, com um CTA "Ver todos os gráficos" que leve à conversão sem perder o município escolhido. Nenhum dado reservado a assinantes pode aparecer na landing.

### Solução e decisões técnicas

- **Rota pública do front (BFF):** `GET /api/pipeline/tce/municipal-preview?codigo_municipio=009`. Ela consulta a rota pública do pipeline `GET /pipeline/tce/overview/municipal` e devolve **somente** a projeção da prévia: total pago, participação por porte e participação de fornecedores locais. Séries mensais, elementos de despesa e valores por porte não saem do servidor. Código inválido, ou que não esteja na lista de municípios do TCE-CE, responde 400 sem chegar a consultar o pipeline.
- **Período:** o pipeline recusa (503) meses ainda não publicados. Por isso a prévia consulta o ano corrente até o fim do mês atual. Se esse período vier zerado, indisponível ou com erro, a prévia usa o exercício anterior completo e avisa na tela ("Ainda não há pagamentos de 2026 publicados… Mostrando o exercício de 2025"). Em 05/11/2026, o pipeline marcava os meses de 2026 como publicados, mas devolvia valores zerados.
- **Sem recálculo no cliente:** "Microempresas" é o `kpis.percentual_participacao_me` do próprio contrato (MEI + ME). Pequeno porte, Demais e Não informado vêm de `participacao_por_porte_empresarial`, e a participação local vem de `kpis.percentual_compras_fornecedores_locais`.
- **Cache:** cada período é guardado com `'use cache'`, com as mesmas durações da Visão Geral: 5 min sem dados, 1 h no ano corrente e 24 h em exercício encerrado. As entradas usam as mesmas tags (`pipeline-tce-overview` e `pipeline-tce-overview:<município>:<ano>`), então `/api/revalidate/pipeline-tce-overview` também invalida a prévia. Erros não são guardados no cache.
- **Fluxo na landing:** a busca do hero passou a gravar `?municipio=<código>` na URL e rolar até a seção "Três perguntas sobre <município>", logo abaixo do hero. O link pode ser compartilhado e o município aparece de novo ao recarregar.
- **CTA e captura de lead:** "Ver todos os gráficos de <município>" leva para `/analitico/municipios` com o município e o mesmo período da prévia. Sem sessão, o `AuthGate` já existente salva essa URL como `returnTo` e exibe a captura de lead (nome, e-mail e telefone validados, como no fluxo de cadastro atual). Depois do link enviado por e-mail, a pessoa volta ao mesmo município. Com sessão, vai direto ao analítico.
- **Cores:** a barra de portes usa `#2058b7`, `#12a08f` e `#d1840f`, mais o cinza `--size-unknown`. A paleta foi validada para daltonismo (separação para daltonismo ΔE ≥ 12). O alerta de contraste do laranja é compensado pela legenda com percentuais escritos. A barra local usa `--origin-local`, a mesma cor do analítico.

### Arquivos afetados

- `features/landing/municipal-preview/model.ts` — tipos, períodos, projeção do contrato, link do CTA e formatação pt-BR;
- `features/landing/municipal-preview/model.test.ts` — testes da projeção, dos períodos e da formatação;
- `features/landing/municipal-preview/service.ts` — consulta ao pipeline com cache e fallback para o ano anterior (somente servidor);
- `features/landing/municipal-preview/use-municipal-preview.ts` — hook do cliente com estados de carregando, sem dados e erro, e opção de tentar novamente;
- `app/api/pipeline/tce/municipal-preview/route.ts` — rota pública da prévia;
- `components/landing/municipal-preview.tsx` — seção visual das três perguntas e CTA;
- `components/landing/municipality-search.tsx` — a busca abre a prévia em vez de navegar ao analítico; usa o formatador de nome compartilhado;
- `components/landing/landing.tsx` — inclui a seção, dentro de `Suspense`, abaixo do hero;
- `docs/branch-updates/CU-86e3y9qcm_Frontend-Exibir-previa-municipal-CTA-e-captura-de-lead.md` — este registro.

### Comportamento esperado

1. O visitante escolhe um município no hero e clica em "Ver dados do município".
2. A URL vira `/?municipio=<código>` e a página rola até "Três perguntas sobre <município>", com skeleton enquanto carrega.
3. A prévia mostra: total pago no período; barra de participação por porte com legenda e percentuais; barra de participação de fornecedores locais.
4. Se nenhum dos dois anos tiver pagamentos, aparece "Ainda não há pagamentos publicados". Em caso de falha, aparece uma mensagem de erro com o botão "Tentar novamente".
5. O CTA leva ao analítico municipal. Sem sessão, aparece a captura de lead com o nome do município.

### Validações executadas

- `npx vitest run`: 35 arquivos e 258 testes passaram, incluindo os 13 novos de `model.test.ts`;
- `npx tsc --noEmit -p .`: sem erros;
- `npx eslint` nos arquivos alterados: sem erros;
- `npm run build`: compilou, e a rota `ƒ /api/pipeline/tce/municipal-preview` foi gerada;
- `next start` local contra o pipeline do deploy:
  - `009` (Alto Santo) e `002` (Abaiara) responderam 200 com fallback para 2025;
  - `999` e `abc` responderam 400;
  - a segunda chamada de `009` respondeu em cerca de 7 ms (cache);
  - `/?municipio=009` respondeu 200.

### Limitações e pendências

- A conferência visual em telas pequenas (celular) ainda não foi feita; o desktop foi aprovado nos dois temas.
- **Consentimento:** o fluxo de cadastro atual (`POST /onboarding` no backend) não recebe um campo de consentimento. A prévia reaproveita esse fluxo e o aviso de uso dos dados já existente. Um checkbox de consentimento persistido depende de decisão de produto e de mudança no backend.
- Enquanto o pipeline devolver 2026 zerado, a prévia mostrará 2025 com o aviso de fallback.
- Fora do escopo, não alterados:
  - `shared/auth/municipality-lead-gate.tsx` tem acentos corrompidos ("est? a caminho", "munic?pio");
  - o front aceita nome com 1 caractere, mas o backend exige 3;
  - a paleta de portes de `shared/styles/tokens.css` não atinge separação mínima para daltonismo (tons pastel indistinguíveis entre si);
  - `features/landing/landing-page.tsx` parece não ser mais usado;
  - a lista `TCE_MUNICIPALITIES` inclui "T.C.M." (código 001) como se fosse um município.

### Como demonstrar

Rode `npm run dev` e abra `http://localhost:3000/?municipio=009`, ou escolha "Alto Santo" na busca do hero. Em uma janela anônima, clique em "Ver todos os gráficos de Alto Santo" para ver a captura de lead com o município preservado.

## 5 de novembro de 2026 — Modo escuro na landing page

### Contexto e problema

A landing era desenhada só no modo claro: `landing.css` fixava cores claras em `.landing-page`. Quando o `ThemeProvider` aplicava `.dark` no `<html>`, por escolha da pessoa ou porque o sistema estava no modo escuro, a página continuava clara. Só as classes utilitárias remapeadas pelo `globals.css` (como `.dark .bg-white`) escureciam. Com isso, o cartão da prévia municipal ficou escuro no meio de uma página clara, com textos azul-marinho quase ilegíveis.

### Solução e decisões técnicas

- As cores claras fixas das superfícies da landing (fundo, brilho do hero, cabeçalho, cartões flutuantes, bloco social, selo, FAQ, ícones, popover da busca, erro da busca e prévia) viraram variáveis `--landing-*`. Os valores claros continuam iguais.
- Um novo bloco `.dark .landing-page` define os valores escuros dessas variáveis e `color-scheme: dark`. O popover da busca é renderizado num portal fora de `.landing-page`, por isso recebeu uma regra `.dark` própria.
- As seções que já são azul-escuras (analítico, cadastro, resultados e rodapé) não mudaram.
- O cabeçalho (`components/header.tsx`, usado só na landing) passou a usar `--landing-header-bg` e a trocar o logo pelo de texto claro no modo escuro (`dark:hidden` / `hidden dark:block`, mesmo padrão do `admin-sidebar`).
- A prévia passou a usar só essas variáveis: classes `landing-preview-card`, `landing-preview-notice` e `landing-preview-skeleton`, em vez de `bg-white`, `Skeleton` e `text-destructive`, que dependem do tema global. O CTA usa `--landing-strong-bg`: azul-marinho no claro e azul no escuro.
- Cores da barra de portes por tema, validadas para daltonismo (contraste e separação entre cores vizinhas):
  - claro: `#2058b7`, `#12a08f` e `#d1840f`, contra `#fcfcfb`;
  - escuro: `#4f86e6`, `#16a392` e `#c8821f`, contra `#131e33`, com todas as verificações aprovadas.

### Arquivos afetados

- `app/teste/landing.css` — variáveis novas, bloco `.dark .landing-page`, popover escuro e classes da prévia;
- `components/header.tsx` — fundo do cabeçalho e logo por tema;
- `components/landing/municipal-preview.tsx` — usa as classes e variáveis da landing.

### Validações executadas

`npx tsc --noEmit -p .` e `npx eslint` nos arquivos alterados passaram sem erros. Os 13 testes de `features/landing` passaram. `/?municipio=009` respondeu 200 no `next dev`. Conferido no navegador, nos modos claro e escuro, o hero e a prévia de Alto Santo (`/?municipio=009`).

### Limitações

As imagens das pessoas e os gradientes laranja do hero não mudam com o tema. As seções azul-escuras usam cores fixas por desenho e ficam iguais nos dois modos.
