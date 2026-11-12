# Atualizações da branch `details_edital`

Este registro reúne alterações funcionais desta branch. Consultas sem mudança no produto e ajustes repetidos da mesma interface foram consolidados ou removidos.

## 2026-11-11 — Detalhe público e apresentação do edital

- **Contexto:** a listagem pública do PNCP direciona para uma página de detalhe do edital.
- **Problema:** a página precisava organizar os dados da contratação, funcionar para visitantes e manter leitura em telas estreitas.
- **Solução:** organizei o detalhe em um painel com cabeçalho, situação, modalidade, identificador, QR/link oficial e ficha do edital. Liberei a rota pública do detalhe e seus anexos na regra compartilhada de acesso.
- **Decisões técnicas:** os dados e a URL oficial vêm da API; estados de erro e carregamento são mantidos. Ícones e badges usam tokens do tema.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`, `features/opportunities/access.ts`, `features/opportunities/access.test.ts`.
- **Comportamento esperado:** visitantes podem consultar detalhes e seguir para a publicação oficial, enquanto as demais áreas privadas continuam protegidas.
- **Validações executadas:** teste de acesso público e privado (12 casos); ESLint, TypeScript e `git diff --check`. A página foi conferida em viewports desktop e celular e em temas claro/escuro.
- **Limitações:** a disponibilidade dos campos depende do retorno da API e da fonte oficial.
- **Como demonstrar:** abrir `/oportunidades`, selecionar um edital e consultar o detalhe sem autenticação.

## 2026-11-11 — Itens, anexos e histórico oficial

- **Contexto:** o detalhe precisava expor conteúdo publicado da contratação em seções navegáveis.
- **Problema:** a página mostrava disponibilidade, mas não permitia consultar os itens e documentos; também não apresentava os eventos de manutenção do edital.
- **Solução:** criei as abas **Itens**, **Anexos** e **Histórico**. Itens e anexos mostram até 10 registros por página; o ícone de olho abre os detalhes fornecidos para cada item. O Histórico consulta `/api/editais/<identificador>/historico`, mostra os eventos mais recentes primeiro e também pagina em grupos de até 10.
- **Decisões técnicas:** consultas são feitas sob demanda e sem cache do navegador. Itens, anexos e histórico usam os campos recebidos da API; ausência de histórico é distinguida de uma resposta disponível sem eventos. Os campos de item que a API não fornece não são inferidos.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`.
- **Comportamento esperado:** selecionar uma aba carrega seu conteúdo real; falhas permitem nova tentativa; as tabelas mantêm rolagem horizontal local quando as colunas não cabem.
- **Validações executadas:** ESLint, TypeScript e `git diff --check`. No edital consultado, `/itens` retornou 20 registros, `/anexos` 9 e `/historico` 38 eventos. A paginação e o detalhe do primeiro item foram conferidos no navegador.
- **Limitações:** a paginação é feita no cliente porque as respostas observadas entregam a coleção completa sem cursor de página.
- **Como demonstrar:** abrir o detalhe e alternar entre as três abas; avançar páginas quando houver mais de 10 registros e abrir o olho de um item.

## 2026-11-11 — Faixa de abas alinhada, animada e responsiva

- **Contexto:** a navegação entre Itens, Anexos e Histórico usa uma linha ativa deslizante.
- **Problema:** estilos base da lista podiam reduzir sua altura em relação aos gatilhos, deslocando a linha ativa; as três opções também precisavam caber sem scroll horizontal.
- **Solução:** distribui as opções em três colunas, alinhei a altura da lista e dos gatilhos pela mesma regra de orientação e mantive o indicador animado no limite inferior da aba ativa.
- **Decisões técnicas:** a linha usa o token `primary`; a animação respeita a preferência por movimento reduzido. Os ajustes ficam localizados nesta tela, sem alterar o componente Tabs compartilhado.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`.
- **Comportamento esperado:** as três abas permanecem visíveis e o indicador acompanha a seleção sem ficar separado da borda inferior.
- **Validações executadas:** ESLint, TypeScript e `git diff --check`; a faixa e a animação foram conferidas no navegador antes da correção final de altura.
- **Limitações:** a correção final da altura não teve nova checagem visual automatizada, pois o navegador Playwright não iniciou neste ambiente.
- **Como demonstrar:** alternar entre Itens, Anexos e Histórico em `/oportunidades/edital/...`.

## 2026-11-11 — QR Code oficial compacto

- **Contexto:** a ação do edital permite abrir a publicação no PNCP e mostrar um QR Code.
- **Problema:** o popover do QR ocupava espaço excessivo.
- **Solução:** conectei o QR à `url_oficial` da API e reduzi a largura do popover para 224 px e o código para 144 px.
- **Decisões técnicas:** o endereço nunca é montado a partir do identificador; o componente usa a URL HTTPS retornada pela publicação.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`, `features/opportunities/components/official-link-qr.tsx`.
- **Comportamento esperado:** passar o mouse ou acionar o botão abre uma prévia menor, mantendo o link oficial e a leitura do código.
- **Validações executadas:** ESLint, TypeScript e `git diff --check`; a abertura do QR e o link foram conferidos antes da redução do tamanho.
- **Limitações:** o tamanho reduzido do popover não foi validado visualmente em navegador neste ambiente.
- **Como demonstrar:** abrir um edital com `url_oficial` e manter o ponteiro sobre a ação PNCP por dois segundos ou ativar o botão de QR.

## 2026-11-11 — Layout responsivo e compacto do detalhe

- **Contexto:** a página reúne ficha, link oficial e tabelas com colunas extensas.
- **Problema:** margens externas consumiam largura no celular, a ficha não aproveitava telas maiores e alturas mínimas das abas deixavam espaço vazio.
- **Solução:** o painel ocupa a largura da tela em celular e ganha gutters e cantos arredondados em telas maiores; a ficha passa a usar uma, duas ou três colunas conforme a largura. Removi a altura mínima fixa das abas e reduzi os espaços entre seções.
- **Decisões técnicas:** tabelas mantêm largura suficiente para leitura e rolam dentro do próprio contêiner. O painel é centralizado e limitado em monitores grandes.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`.
- **Comportamento esperado:** o conteúdo se adapta de celular a desktop, sem margem externa no painel móvel nem rolagem horizontal da página causada pelas tabelas.
- **Validações executadas:** ESLint, TypeScript e `git diff --check`.
- **Limitações:** a validação visual automatizada nos breakpoints não foi concluída porque o Playwright não iniciou o navegador instalado neste ambiente.
- **Como demonstrar:** conferir a tela em 320, 390, 768, 1024 e 1440 px; em telas estreitas, a rolagem deve ficar dentro das tabelas.

## 2026-11-11 — Cores temáticas nos status e ícones da listagem

- **Contexto:** a listagem pública mostra status dos editais e ícones de busca, filtros e informações dos cartões.
- **Problema:** badges de status e parte dos ícones não acompanhavam o acento visual selecionado.
- **Solução:** status oficial usa a variante primária do Badge e status derivado usa acento translúcido. Ícones da busca, voz, atualização, localização, itens, anexos, fonte e carregamento usam os tokens de ícone do tema; ícones de erro mantêm sua cor semântica.
- **Decisões técnicas:** cores vêm de tokens de tema, sem valores fixos. O conteúdo dos status continua sendo o retornado pela API.
- **Arquivos afetados:** `features/editais/edital-card.tsx`, `features/editais/editais-filtros.tsx`, `features/editais/editais-lista.tsx`.
- **Comportamento esperado:** o status “Divulgado no PNCP” e os ícones da tela inicial acompanham tema claro/escuro e acento escolhido.
- **Validações executadas:** ESLint direcionado aos componentes, TypeScript e `git diff --check`.
- **Limitações:** não altera classificações ou textos de status.
- **Como demonstrar:** abrir `/oportunidades` e alternar tema e acento.

## 2026-11-11 — Validação instantânea da página de perfil

- **Contexto:** o Next.js 16.4.3 valida a navegação instantânea dos segmentos durante o desenvolvimento.
- **Problema:** `/oportunidades/perfil` era descartada pelo validador `instant-unrendered-segment`.
- **Solução:** defini `export const instant = false` somente na página de perfil, que carrega dados autenticados.
- **Decisões técnicas:** a exceção fica na rota específica; as demais páginas continuam sob validação normal.
- **Arquivos afetados:** `app/oportunidades/perfil/page.tsx`.
- **Comportamento esperado:** a rota de perfil deixa de ser descartada pelo validador de navegação instantânea.
- **Validações executadas:** ESLint direcionado à página, TypeScript e `git diff --check`.
- **Limitações:** a navegação até essa página pode aguardar sua renderização.
- **Como demonstrar:** acessar `/oportunidades/perfil` durante `next dev`.
