# Atualizações da branch `develop`

Este documento reúne as alterações feitas na branch `develop` para que contexto, decisões, arquivos, validações e demonstração permaneçam disponíveis em um único lugar.

## 29 de outubro de 2026 — Consulta por município no hero

### Contexto e problema

A landing pública da rota `/` é renderizada por `Landing`, em `components/landing/teste-landing.tsx`. Nela, a chamada principal do hero levava à listagem de oportunidades, enquanto a consulta de município ficava abaixo da ilustração, junto a um card com seis rótulos institucionais. Isso separava a ação de consulta do conteúdo principal indicado pela captura de referência.

### Solução e decisões técnicas

O formulário existente `MunicipalitySearch` foi colocado no espaço da ação principal do hero. Assim, o seletor e o botão de consulta ficam lado a lado em telas largas e se empilham em telas estreitas. A validação, a lista oficial de municípios e a navegação para os dados municipais continuam no mesmo componente.

O card com os rótulos “Empresas”, “Prefeituras”, “Dados públicos”, “Oportunidades”, “Municípios” e “Transparência” foi removido da composição da landing. Nenhum outro texto, seção ou elemento visual do hero foi reposicionado.

### Arquivos afetados

- `components/landing/teste-landing.tsx` — move a consulta para a posição da ação do hero e remove o card de rótulos;
- `app/teste/landing.css` — remove o espaçamento de card do formulário e mantém a apresentação responsiva no hero;
- `docs/branch-updates/develop.md` — registra esta alteração.

### Comportamento esperado

Ao abrir `/`, o seletor e o botão “Ver dados do município” aparecem abaixo do texto do hero, no lugar anteriormente ocupado pela ação de explorar oportunidades. Selecionar um município e enviar continua direcionando à análise municipal do ano corrente. A faixa de seis rótulos deixa de aparecer.

### Validações e limitações

ESLint do componente alterado foi executado e aprovado. `npx.cmd tsc --noEmit` foi executado, mas falhou em `.next/types/validator.ts` ao tentar resolver `app/(auth)/login-old/page.js`, arquivo que já aparece removido no estado de trabalho antes desta alteração; também reportou uma incompatibilidade derivada nesse validador. Não foram executados testes, build ou validação visual. O comportamento visual em navegador permanece sem confirmação.

### Como demonstrar

1. Abrir a rota `/` em uma tela larga e confirmar que o seletor e o botão aparecem juntos abaixo da descrição do hero.
2. Reduzir a largura da tela e confirmar que os controles se empilham sem ultrapassar o conteúdo.
3. Confirmar que o card dos seis rótulos não aparece.
4. Selecionar um município e enviar a consulta para conferir a navegação aos dados municipais.

### Refinamento de posição — 29 de outubro de 2026

A pedido do usuário, o formulário municipal foi afastado um pouco do texto do hero: o espaço superior aumentou 12 px em telas largas e 8 px nas regras responsivas. O ajuste atua apenas no espaçamento da ação; título, descrição, ilustração e demais seções permanecem na mesma posição. Validação realizada: `git diff --check`. Não foi feita nova validação visual em navegador.

## 29 de outubro de 2026 — Reequilíbrio vertical da hero

### Contexto e solução

Na captura desktop, título, descrição, consulta e ilustração ocupavam a metade superior da área principal, deixando uma área vazia desproporcional abaixo. O primeiro ajuste usava espaçamento entre 112 e 132 px somente para viewports com pelo menos 850 px de altura. A captura de referência mostrou que, com zoom do navegador a 100% e escala de tela de 1,25, uma janela física de 1920 × 945 corresponde a viewport CSS de 1536 × 756; por isso, aquele breakpoint nem era ativado. O ajuste foi corrigido para telas largas (`min-width: 1001px`) com `clamp(40px, 8svh, 60px)`. No viewport CSS de referência, isso adiciona 60 px de respiro superior (75 px na captura física), reduzindo o espaço vazio visual abaixo sem alterar o conteúdo ou a composição em telas menores.

### Arquivos afetados e demonstração

- `app/teste/landing.css` — aumenta o respiro superior da hero em desktop largo e alto;
- `docs/branch-updates/develop.md` — registra o refinamento.

Abrir `/` em uma tela larga com zoom do navegador a 100% para observar o conteúdo distribuído mais ao centro verticalmente. Em tablet e mobile, conferir que o espaçamento adicional não se aplica.

### Validações e limitações

Capturas locais foram feitas para a janela física de referência (1920 × 945) reproduzindo viewport CSS de 1536 × 756, DPR 1,25 e zoom do navegador a 100%; e em mobile (390 × 844). A captura desktop usa a escala visual da referência e confirma que o espaço superior aumenta sem alterar a escala da interface. No mobile, o breakpoint desktop não se aplica. A captura mobile também deixa visíveis problemas preexistentes de recorte do título e sobreposição da ilustração com a área do botão; eles não foram alterados neste ajuste desktop. ESLint do componente ativo `components/landing/landing.tsx` passou.

O detector de layout do Impeccable foi executado sobre o CSS e o componente ativos e não reportou findings (`[]`). A captura desktop final foi feita no Edge headless com perfil temporário sem configuração de zoom, viewport CSS 1536 × 756 e DPR 1,25, gerando imagem física de 1920 × 945. `git diff --check` passou. Não foi executado build ou teste automatizado.

## 2026-10-29 - Preservar compatibilidade do valor dos elementos no overview

### Contexto e problema

A suíte falhava em `features/analytics/pipeline/view-model.test.ts`: os elementos do overview ainda podem trazer `valor_liquido_centavos`, e o view model lia apenas `valor_final_centavos`, produzindo zero no gráfico e nos indicadores da seção.

### Solução e decisão técnica

O schema de elementos do overview aceita os dois campos e o view model prioriza `valor_final_centavos`, usando `valor_liquido_centavos` como compatibilidade para o contrato do overview. Esta adaptação limita-se ao overview e preserva em `/despesas` o contrato próprio, que expõe apenas valor final. Os números permanecem em centavos e não recebem fator de multiplicação.

### Arquivos afetados

- `features/analytics/pipeline/types.ts` - campo compatível adicionado ao schema;
- `features/analytics/pipeline/view-model.ts` - leitura com prioridade ao campo final e fallback do overview;
- `docs/branch-updates/develop.md` - histórico cumulativo da branch.

### Comportamento esperado

O overview apresenta o valor informado pelo serviço para os elementos de despesa, seja o campo final ou o campo líquido específico do contrato de overview; o valor em centavos é preservado.

### Validações

- `npm.cmd test`: 29 arquivos e 200 testes passaram;
- `npx.cmd tsc --noEmit`: em execução no momento deste registro.

### Como demonstrar

Executar `npm test` e abrir a Visão Geral analítica para conferir os valores por elemento de despesa.

Validação final: `npx.cmd tsc --noEmit` passou sem erros, assim como a suíte completa `npm.cmd test` (29 arquivos, 200 testes).

## 30 de outubro de 2026 — Alinhamento da criação de produtos e preços ao contrato de billing

### Contexto e problema

Na tela `/admin/precos`, os formulários coletavam moeda e periodicidade embora o contrato de `api-frontend.md` não ofereça esses campos nas rotas de criação. As rotas locais validavam os corpos com Zod, que remove campos desconhecidos antes de encaminhá-los; portanto, esses valores extras da interface não chegavam ao backend. A inspeção dos logs do backend em execução identificou uma tentativa com código `ANALYTICS2`. O serviço aceita somente `ANALYTICS`, `OPPORTUNITIES`, `BUNDLE` e `TEAMS`; o controller lançava um `ZodError` não mapeado, que virava 500 e era mostrado pelo frontend como 502.

### Solução e decisões técnicas

Os tipos, esquemas de validação e formulários agora representam somente os campos documentados. A escolha de moeda e periodicidade foi removida para não sugerir opções que as rotas de criação não aceitam; o texto informa a periodicidade mensal mostrada no exemplo de resposta do contrato. O código do produto agora é validado contra o enum atualmente aceito pelo backend, tanto no formulário quanto na rota local, impedindo que códigos como `ANALYTICS2` cheguem ao controller e terminem em 500. O repositório demonstrativo também usa periodicidade mensal por padrão. As rotas, autenticação, unidades em centavos e formatos de resposta permanecem conforme o contrato.

### Arquivos afetados

- `features/admin/billing/types.ts` — restringe os DTOs de criação aos campos documentados;
- `features/admin/billing/schemas.ts` — valida os corpos e limita o código do produto ao enum do backend;
- `features/admin/billing/components/billing-forms.tsx` — remove controles não suportados e informa periodicidade mensal;
- `features/admin/billing/demo-billing.ts` — alinha a criação simulada ao padrão mensal;
- `features/admin/billing/billing.test.ts` — atualiza os exemplos de payload esperados;
- `docs/branch-updates/develop.md` — registra a alteração.

### Comportamento esperado

Criar produto envia `POST /admin/billing/products` com `{ code, name, description, amountInCents }`; código fora de `ANALYTICS`, `OPPORTUNITIES`, `BUNDLE` e `TEAMS` é rejeitado localmente com erro de validação 422. Adicionar preço envia `POST /admin/billing/products/:id/prices` com `{ amountInCents }`. O valor continua sendo convertido para centavos antes da chamada.

### Validações e limitações

O teste de billing passou (13 testes); ESLint dos arquivos alterados e `tsc --noEmit` passaram; `git diff --check` passou. O contrato foi comparado ao arquivo `api-frontend.md` fornecido. O ajuste elimina controles não suportados, mas não confirma nem corrige a causa do erro 5xx. Para identificar a falha do backend/Stripe é necessário o log ou corpo original da resposta e uma chamada autenticada real. A documentação não especifica criação de preço anual nessas rotas.

### Como demonstrar

Na tela `/admin/precos`, abrir Novo produto e confirmar que há apenas código, nome, descrição e valor do primeiro preço, com a indicação de cobrança mensal. Criar o produto e conferir no Network o `POST /api/admin/billing/products` e o encaminhamento do mesmo corpo documentado. Em seguida, adicionar preço e conferir que o corpo contém apenas `amountInCents`.
## 4 de novembro de 2026 — Acesso a temas no menu do usuário

### Contexto e problema

O menu aberto ao clicar no usuário oferecia o atalho para “Meu Perfil”, mas não tinha uma forma direta de ajustar a aparência da plataforma.

### Solução e decisões técnicas

Foi adicionada a opção “Temas” imediatamente abaixo de “Meu Perfil”. A opção abre o diálogo `ThemeCustomizerDialog`, reutilizando os controles de aparência e cor existentes e mantendo a interação dentro do menu do usuário.

### Arquivos afetados

- `shared/layout/app-shell.tsx` — inclui a ação de temas no menu e controla a abertura do diálogo;
- `docs/branch-updates/develop.md` — registra a atualização.

### Comportamento esperado

Ao clicar no usuário, selecionar “Temas” abre os controles de tema e cor de destaque. As escolhas continuam usando o estado compartilhado do provedor de tema.

### Validações e limitações

Validações automatizadas não executadas nesta atualização.

### Como demonstrar

Abrir o menu do usuário no cabeçalho, selecionar “Temas” logo abaixo de “Meu Perfil” e alterar modo ou cor de destaque.
## 4 de novembro de 2026 — Tokens de tema na Visão Geral analítica

### Contexto e problema

A Visão Geral tinha regras visuais próprias que fixavam cores de cartões, texto, bordas e destaque. Isso fazia partes da página permanecerem com a identidade azul original ao alterar o tema ou a cor de destaque, diferente dos componentes shadcn que usam os tokens semânticos compartilhados.

### Solução e decisões técnicas

As variáveis de apresentação usadas pela Visão Geral agora apontam para tokens semânticos como `--foreground`, `--muted-foreground`, `--primary`, `--border`, `--background`, `--card`, `--accent` e `--muted`. A paleta `--chart-1` é vinculada localmente a `--primary` nessa página, permitindo que a cor de destaque escolhida atualize a série principal sem alterar os demais gráficos do analítico. As cores categóricas dos elementos de despesa seguem distintas para preservar a leitura da distribuição.

### Arquivos afetados

- `app/globals.css` — conecta os estilos da Visão Geral e a paleta de gráficos aos tokens compartilhados de tema;
- `docs/branch-updates/develop.md` — registra a atualização.

### Comportamento esperado

Ao alternar entre tema claro e escuro, títulos, cartões, filtros, bordas, textos secundários, ícones e painéis da Visão Geral usam as cores semânticas correspondentes. Ao trocar a cor de destaque, os destaques e a série principal dos gráficos acompanham a nova cor. A distribuição categórica mantém cores próprias para diferenciar categorias.

### Validações e limitações

Validações automatizadas não executadas nesta atualização. A conferência visual deve cobrir os temas claro e escuro e ao menos uma cor de destaque diferente da azul padrão.

### Como demonstrar

Abrir `/analitico`, usar “Temas” no menu do usuário, alternar claro/escuro e selecionar outra cor de destaque. Conferir filtros, indicadores, títulos, cartões e gráficos da Visão Geral.
## 4 de novembro de 2026 — Consolidação dos tokens globais de tema e gráficos

### Contexto e problema

O CSS global tinha um segundo bloco de tema que redefinia variáveis canônicas como fundo, texto, borda e séries, além de selecionar modo por `data-theme`. O `ThemeProvider` já existente persiste `theme` e `accent`, aplica a classe `.dark` e o atributo `data-accent`, mas não define `data-theme`; por isso, aquelas regras podiam sobrepor as escolhas reais. Os gráficos de pizza e dispersão também usavam somente cinco cores padrão.

### Solução e decisões técnicas

O bloco duplicado foi consolidado em aliases semânticos ligados aos tokens shadcn existentes, como `--background`, `--foreground`, `--card`, `--border`, `--primary`, `--muted` e `--chart-tooltip-background`. O provider e o armazenamento existente foram preservados. A paleta central passou a oferecer `--chart-6` a `--chart-9`, com variantes legíveis no modo escuro, e os componentes compartilhados de pizza e dispersão agora percorrem as nove séries. O estilo de gráficos Recharts seleciona a variante escura pela classe `.dark`, respeitando a escolha do provider mesmo quando diverge da preferência do sistema. O destaque azul no modo escuro também recebeu valores próprios para contraste.

### Arquivos afetados

- `app/globals.css` — substitui redefinições concorrentes por aliases semânticos e centraliza a paleta de nove séries;
- `components/charts/chart-context.tsx` — amplia as cores padrão de dispersão para nove séries;
- `components/charts/pie-context.tsx` — amplia as cores padrão da pizza para nove fatias;
- `components/ui/chart.tsx` — aplica cores de configuração do Recharts segundo a classe de tema efetiva;
- `docs/branch-updates/develop.md` — registra a atualização.

### Comportamento esperado

As escolhas claro, escuro e automático continuam controladas pelo mesmo `ThemeProvider`. Os aliases de superfície, texto, destaque, tabela, formulário, KPI e gráfico acompanham os tokens semânticos. A cor de destaque e as séries de gráficos variam com os tokens ativos, mantendo cores distintas entre séries.

### Validações e limitações

ESLint dos componentes de gráfico alterados passou. `npm run build` passou, incluindo compilação Next.js, checagem TypeScript e geração das páginas. `git diff --check` passou. Inspeção visual automatizada não foi executada: o workspace não tem Playwright instalado nem comando de navegador disponível, e não foi adicionada dependência. As combinações dos nove destaques não foram conferidas individualmente em navegador.

### Como demonstrar

Abrir o personalizador de temas e conferir combinações claro + azul, escuro + bronze, automático + violeta, claro + menta e escuro + grafite. Revisar cartões, tabelas, controles, foco, tooltips e gráficos com mais de cinco séries/fatias.
## 4 de novembro de 2026 — Revisão de cores dinâmicas na Visão Geral e gráficos

### Contexto e problema

A revisão dos estilos encontrou cores fixas fora dos tokens globais em cartões KPI, cursor de data dos gráficos, padrões de gráfico, exportação de imagem e estados do calendário. O shell analítico também redefinia tokens de superfície que já existem em `shared/styles/tokens.css`, e alguns estilos de painel mantinham cores duplicadas para claro e escuro.

### Solução e decisões técnicas

Os fundos, textos, bordas, destaques, sombras, filtros, tabelas, KPIs e status usam aliases semânticos ligados aos tokens shadcn já existentes. A Visão Geral e o shell analítico herdam `background`, `card`, `muted`, `border`, `primary` e as sombras globais; a série principal continua usando `--chart-1`, enquanto cores categóricas mantêm distinção por porte, origem e elemento de despesa. O KPI compartilhado, o marcador de data, a textura de destaque e o PNG copiado agora consultam variáveis do tema. Os gráficos mantêm `--chart-1` a `--chart-9`, com uso padrão de nove cores em pizza/dispersão e seletores Recharts para neutralizar apenas os strokes padrão da biblioteca.

### Arquivos afetados

- `app/globals.css` — substitui cores duplicadas no shell analítico por tokens semânticos, centraliza aliases de estado/ícone/filtro e adiciona aliases de informação/erro;
- `shared/components/kpi-card.tsx` — troca fundos e ícones fixos por tokens de primário, sucesso e alerta;
- `shared/components/copy-chart-button.tsx` — compõe a imagem exportada com as cores do tema ativo;
- `components/charts/pattern-preset.tsx` — usa a série de destaque para o padrão de acento;
- `components/charts/tooltip/date-ticker.tsx` — usa tokens primários no marcador da linha do tempo;
- `components/charts/tooltip/tooltip-box.tsx` — remove sombras fixas do tooltip e usa a sombra semântica;
- `components/ui/chart.tsx` — usa sombra e borda semânticas no tooltip Recharts;
- `docs/branch-updates/develop.md` — registra a revisão.

### Comportamento esperado

Claro, escuro e automático continuam sob o mesmo `ThemeProvider`. A mudança de destaque atualiza indicadores, navegação, foco, séries primárias e ícones sem recarregar. Cards, tabelas, filtros, tooltips, exportações e estados mantêm contraste por tokens de superfície e status, sem unificar as cores categóricas dos gráficos.

### Validações e limitações

`npm.cmd run lint` passou sem erros, com dois avisos de imports não utilizados em `features/profile/components/profile-section-navigation.tsx`. `npm.cmd run build` passou, incluindo compilação Next.js, checagem TypeScript e geração de 65 páginas estáticas. A inspeção visual das combinações de tema não foi executada nesta atualização; nenhuma dependência nova foi adicionada.

### Como demonstrar

No menu do usuário, escolher Claro/Azul, Escuro/Bronze, Automático/Violeta, Claro/Menta e Escuro/Grafite. Conferir a Visão Geral, os indicadores, a tabela de municípios, tooltips, navegação, foco, cursor de data e cópia do gráfico.

## 4 de novembro de 2026 — Títulos e ícones das seções analíticas adaptados ao tema

### Contexto e problema

O título da Visão Geral já usava `analytics-overview-title`, mas as demais páginas analíticas renderizavam títulos com classes locais de tamanho e peso. Isso deixava a hierarquia visual diferente entre seções. Alguns ícones também dependiam diretamente de `text-primary` em vez de declarar o alias semântico de ícone do tema.

### Solução e decisões técnicas

O componente compartilhado `PageHeader` agora usa `analytics-overview-title`, garantindo que os títulos das demais seções herdem a cor, tipografia e transição definidas no CSS global. A classe global `analytics-section-icon` liga os ícones temáticos a `--icon-accent` e à transição de cor do tema. Ela foi aplicada a ícones de filtros, seleção municipal, metodologia, metas, aviso de cadastro e estado de carregamento; ícones de erro, exclusão e status preservam seus tokens semânticos próprios.

### Arquivos afetados

- `features/analytics/components/page-header.tsx` — usa a classe compartilhada de título;
- `features/analytics/components/global-filters.tsx`, `overview-filters.tsx` e `tce-municipality-select.tsx` — alinham ícones de filtro ao alias de acento;
- `features/analytics/pages/compare.tsx`, `goals.tsx`, `methodology.tsx` e `municipality-detail.tsx` — aplicam o alias aos ícones temáticos;
- `app/globals.css` — define o estilo global `analytics-section-icon` ligado aos tokens de tema;
- `docs/branch-updates/develop.md` — registra esta atualização.

### Comportamento esperado

Os títulos renderizados pelo cabeçalho compartilhado mantêm a aparência e a cor adaptável do título da Visão Geral. Ícones temáticos acompanham `--icon-accent` quando a pessoa alterna tema ou cor de destaque, sem alterar as cores de erro ou de status.

### Validações e limitações

`npm.cmd run lint` passou sem erros, com dois avisos de imports não utilizados em `features/profile/components/profile-section-navigation.tsx`. `npm.cmd run build` passou, incluindo compilação Next.js, checagem TypeScript e geração de 65 páginas estáticas. `git diff --check` passou. A inspeção visual em navegador não foi executada.

### Como demonstrar

Abrir as seções de Municípios, Análise territorial, Comparar resultados, Despesas, Metodologia e Metas. Alternar entre temas claro/escuro e cores de destaque no menu do usuário e conferir títulos, ícones de filtro e ícones ilustrativos.

## 9 de novembro de 2026 — Checkout de assinatura com Stripe em modo teste

### Contexto e problema

A tela de assinatura tinha um modo de apresentação controlado por `NEXT_PUBLIC_PRESENTATION_PAYMENT_MODE`. Ele substituía o catálogo oficial por planos fictícios, oferecia um botão que simulava o pagamento e mostrava um retorno de sucesso sem criar checkout no Stripe. Essa jornada impedia validar o checkout usando as credenciais de teste do Stripe.

### Solução e decisões técnicas

O seletor de modo de apresentação e seus caminhos de pagamento simulado foram removidos. A listagem de planos agora sempre consulta a API; se ela falhar, a interface não inventa planos nem permite contratar com valores locais. Com a API e as chaves Stripe de teste configuradas, a jornada utiliza o `PaymentElement`, cria o checkout no backend e aguarda a confirmação do webhook para liberar permissões.

### Arquivos afetados

- `features/subscriptions/use-subscription.ts` — remove o desvio de apresentação e deixa a lista vazia quando a API falha;
- `features/subscriptions/components/payment-page.tsx` — retira o checkout fictício e mantém o checkout Stripe;
- `features/subscriptions/components/profile-choice.tsx` — remove o aviso e o CTA de simulação;
- `features/subscriptions/components/return-page.tsx` — remove o estado de sucesso simulado;
- `features/subscriptions/types.ts` e `features/subscriptions/subscriptions.test.ts` — retiram o catálogo e o cenário de apresentação;
- `features/subscriptions/presentation-mode.ts` e `features/subscriptions/demo-plans.ts` — removidos;
- `docs/branch-updates/develop.md` — registra esta atualização.

### Comportamento esperado

Os planos e preços exibidos vêm da API. O botão de assinatura inicia o fluxo real de checkout do Stripe, que pode usar chaves de teste no ambiente correspondente. Um redirecionamento do navegador não concede acesso: a tela de retorno continua consultando a assinatura confirmada pelo backend.

### Validações e limitações

A busca global nos arquivos de código não encontrou referências restantes ao modo `PRESENTATION_PAYMENT_MODE`, ao retorno `simulated` nem ao catálogo `presentation`. `npm.cmd run lint -- --no-cache features/subscriptions`, `npm.cmd run build` e `git diff --check` passaram. Testes automatizados, integração com Stripe de teste e confirmação real via webhook não foram executados nesta atualização.

### Como demonstrar

Configure a chave pública Stripe de teste no frontend, credenciais de teste e preços de teste no backend, além do webhook de teste necessário para atualizar a assinatura. Carregue os planos pela API, selecione um perfil elegível, use um cartão de teste Stripe e confira que o acesso só aparece após o webhook confirmar a assinatura.
