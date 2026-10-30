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
