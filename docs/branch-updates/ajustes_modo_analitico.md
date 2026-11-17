# Atualizações da branch `ajustes_modo_analitico`

## 2026-11-16 — Remoção do fundo claro em Encontrar editais

- **Contexto:** a página de oportunidades (seção “Encontrar editais”) exibia uma camada cinza clara por trás da barra de pesquisa e do conteúdo principal.
- **Problema:** o fundo aplicado ao contêiner compartilhado da página criava um contraste visual indesejado na área de pesquisa.
- **Solução:** removida a classe `bg-muted/20` do contêiner `OpportunityPage`; os fundos próprios de controles, cards e painéis permanecem definidos em seus componentes.
- **Decisões técnicas:** alteração feita no componente compartilhado de apresentação da página de oportunidades, sem mexer no estado ou no comportamento da busca.
- **Arquivos afetados:** `features/opportunities/components/opportunity-ui.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** a área atrás da barra de pesquisa fica sem o fundo cinza claro, usando o fundo base da aplicação.
- **Validações executadas:** inspeção do componente e dos estilos aplicados à busca; nenhuma suíte de testes ou build foi executada.
- **Limitações:** a verificação foi feita no código, sem inspeção visual em navegador.
- **Como demonstrar:** abrir `/oportunidades` e observar o espaço ao redor e atrás da barra de busca em “Encontrar editais”.

## 2026-11-16 — Fundo escuro na página Encontrar editais

- **Contexto:** foi solicitado aplicar um tom escuro ao fundo da página de editais, alinhado à cor já usada no produto.
- **Problema:** a área principal precisava de um fundo escuro consistente.
- **Solução:** aplicado `#0b234f` ao contêiner reutilizável `OpportunityPage`, valor correspondente ao token `--navy` da paleta.
- **Decisões técnicas:** a mudança no componente compartilhado alcança as páginas de oportunidades que o reutilizam.
- **Arquivos afetados:** `features/opportunities/components/opportunity-ui.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** o fundo das páginas do módulo de oportunidades fica em azul-marinho escuro; superfícies próprias de componentes permanecem visíveis acima dele.
- **Validações executadas:** conferência do token `--navy`; `git diff --check`. Nenhum teste, build ou inspeção visual em navegador foi executado.
- **Limitações:** confirmação visual depende de abrir a aplicação no navegador.
- **Como demonstrar:** abrir `/oportunidades` e conferir o fundo atrás da busca e dos cards.

## 2026-11-16 — Header escuro do módulo de oportunidades

- **Contexto:** após aplicar o fundo escuro à área de conteúdo, a captura mostrou que o header superior ainda permanecia preto/cinza e não acompanhava a sidebar.
- **Problema:** o header das páginas exibia `bg-background/95`, diferente da superfície e dos tokens da sidebar.
- **Solução:** header global do módulo de oportunidades agora usa `bg-sidebar`, `text-sidebar-foreground` e `border-sidebar-border`, reutilizando as cores do tema da navegação.
- **Decisões técnicas:** alteração limitada ao header no shell compartilhado, sem mexer no fundo escuro previamente aplicado à página.
- **Arquivos afetados:** `features/opportunities/components/opportunity-sidebar.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** a faixa superior acompanha a cor da sidebar e mantém contraste tipográfico pelo token de foreground correspondente.
- **Validações executadas:** revisão dos tokens/classes usados; `git diff --check`. Sem teste visual em navegador.
- **Limitações:** a captura atualizada depende da recarga da aplicação local.
- **Como demonstrar:** recarregar `/oportunidades` e comparar a cor do header atrás de “Encontrar editais” com a sidebar.

## 2026-11-16 — Mais espaço entre os cards de edital

- **Contexto:** foi solicitado aumentar a distância visual entre os cards na listagem pública de editais.
- **Problema:** o espaçamento anterior de 0,75rem deixava os cards muito próximos.
- **Solução:** alterado o espaçamento vertical do contêiner da lista de `space-y-3` para `space-y-6` (1,5rem).
- **Decisões técnicas:** ajuste restrito à lista de resultados; espaçamento interno dos cards e espaçamento dos estados de carregamento continuam iguais.
- **Arquivos afetados:** `features/editais/editais-lista.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** os cards consecutivos ficam separados por 24px.
- **Validações executadas:** `git diff --check`; nenhum teste ou build executado.
- **Limitações:** não foi feita inspeção visual em navegador.
- **Como demonstrar:** abrir a listagem pública de editais com mais de um resultado e observar o espaço entre cards.

## 2026-11-16 — Remoção do fundo atrás da busca de editais

- **Contexto:** a captura mais recente mostrou uma faixa clara atrás da barra de pesquisa na página `/oportunidades`.
- **Problema:** a seção de filtros definia explicitamente `bg-card`, criando um painel claro sobre o fundo escuro da página.
- **Solução:** removido `bg-card` da seção de filtros para que ela herde o fundo escuro da página.
- **Decisões técnicas:** o fundo próprio do campo de busca e dos outros controles não foi alterado.
- **Arquivos afetados:** `features/editais/editais-filtros.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** a faixa atrás da busca deixa de ser clara; o campo e os demais controles mantêm suas superfícies próprias.
- **Validações executadas:** `git diff --check`; sem testes, build ou inspeção visual no navegador.
- **Limitações:** a confirmação visual depende de recarregar a aplicação local.
- **Como demonstrar:** abrir `/oportunidades` e observar a área da busca e dos filtros.

## 2026-11-16 — QR Code visível no card do edital

- **Contexto:** foi solicitado deixar o QR Code do edital visível dentro do card, no canto superior direito, onde há espaço.
- **Problema:** o acesso ao QR Code estava disponível apenas em uma interação/área de detalhe, sem visualização direta no card da listagem.
- **Solução:** o card agora renderiza um QR Code compacto e visível no canto superior direito quando recebe uma URL oficial HTTPS válida.
- **Decisões técnicas:** reaproveitado o pacote `react-qr-code` já usado no projeto; URL oficial não segura ou ausente não gera QR. Status do edital permanece junto ao QR no cabeçalho.
- **Arquivos afetados:** `features/editais/edital-card.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** cards com publicação oficial exibem QR Code de 72px no topo direito, que aponta para a URL oficial do PNCP; cards sem URL não exibem espaço vazio.
- **Validações executadas:** revisão da condição de URL HTTPS e `git diff --check`; nenhum teste, build ou inspeção visual no navegador executado.
- **Limitações:** cards estreitos podem reduzir a largura do texto do cabeçalho para acomodar o QR Code.
- **Como demonstrar:** abrir `/oportunidades` com resultados que tenham `url_oficial` HTTPS e verificar o QR no topo direito do card.

## 2026-11-16 — QR Code visível no card do edital

- **Contexto:** foi solicitado deixar o QR Code do edital visível dentro do card, no canto superior direito, onde há espaço.
- **Problema:** o QR Code não estava visível diretamente na listagem de cards.
- **Solução:** o card agora renderiza um QR Code compacto no canto superior direito quando recebe uma URL oficial HTTPS válida.
- **Decisões técnicas:** reutilizado o pacote `react-qr-code` já presente no projeto; URLs ausentes ou que não sejam HTTPS não geram QR Code. Os indicadores de situação continuam no cabeçalho.
- **Arquivos afetados:** `features/editais/edital-card.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** cards com `url_oficial` HTTPS exibem QR Code de 72px que aponta à publicação oficial; cards sem URL não exibem um espaço reservado.
- **Validações executadas:** conferida a condição de URL HTTPS e executado `git diff --check`; sem testes, build ou inspeção visual.
- **Limitações:** não foi verificada a composição visual em telas estreitas.
- **Como demonstrar:** abrir `/oportunidades` com resultados que tenham `url_oficial` HTTPS e verificar o QR no topo direito de cada card.

## 2026-11-16 — QR Code exposto nos detalhes do edital

- **Contexto:** foi esclarecido que o QR Code deveria ficar visível na tela de detalhes do edital, dentro do painel, e não na listagem de cards.
- **Problema:** a implementação anterior colocou o QR Code no card da listagem e manteve o QR da página de detalhes como popover.
- **Solução:** removido o QR Code do card de listagem. Nos detalhes, ele agora fica sempre visível no canto superior direito ao lado do título, com botão para abrir a publicação oficial no PNCP.
- **Decisões técnicas:** o componente compartilhado `OfficialLinkQr` recebeu o modo opcional `visible`; o modo popover padrão segue disponível para outros usos. O QR aparece apenas quando há URL HTTPS válida.
- **Arquivos afetados:** `features/editais/edital-card.tsx`; `features/editais/edital-detalhe.tsx`; `features/opportunities/components/official-link-qr.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** ao abrir os detalhes do edital, o QR Code aparece no topo à direita e pode ser escaneado sem abrir popover; na lista, o QR Code não aparece.
- **Validações executadas:** `git diff --check`; nenhum teste ou build foi executado.
- **Limitações:** não foi feita inspeção visual no navegador, especialmente em larguras móveis.
- **Como demonstrar:** na listagem, abrir “Ver detalhes” em um edital com `url_oficial` HTTPS e conferir o QR no canto superior direito do título.

## 2026-11-16 — QR visível e estado de link ausente nos detalhes

- **Contexto:** foi informado que o QR Code não estava visível na página de detalhes.
- **Problema:** a área de QR era omitida por completo quando `url_oficial` estava ausente ou não era HTTPS, dificultando distinguir falha de layout da ausência do link fornecido pela fonte.
- **Solução:** reservado um espaço fixo e visível no canto superior direito do cabeçalho. Ele exibe o QR Code quando existe URL HTTPS; caso contrário, informa que a fonte não retornou link oficial válido.
- **Decisões técnicas:** não foi inventado nem construído um link alternativo. A página mantém a proveniência do endereço oficial recebido no contrato.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** a área do QR fica visível em qualquer caso; o QR aparece apenas quando há URL oficial HTTPS válida e o estado de indisponibilidade explica quando ela falta.
- **Validações executadas:** revisão da renderização condicional e `git diff --check`; sem teste, build ou inspeção visual.
- **Limitações:** se a API não fornecer `url_oficial`, não é possível gerar um QR correto para a publicação oficial sem mudar o contrato.
- **Como demonstrar:** abrir detalhes de um edital com URL oficial e conferir o QR no canto superior direito; se a URL estiver ausente, conferir a mensagem no mesmo local.

## 2026-11-16 — Alinhamento horizontal dos detalhes com o QR

- **Contexto:** foi solicitado alinhar situação e demais informações na horizontal com o QR Code na página de detalhes, e aumentar QR e botão se necessário.
- **Problema:** metadados ficavam abaixo do título e separados da área do QR.
- **Solução:** em telas a partir do breakpoint `sm`, título e metadados ocupam a coluna esquerda, enquanto QR e botão ficam na coluna direita, alinhados no mesmo bloco. Em telas estreitas, o conteúdo empilha para preservar legibilidade.
- **Decisões técnicas:** QR ampliado de 112px para 144px e botão para 44px de altura.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`; `features/opportunities/components/official-link-qr.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** situação, modalidade e identificador aparecem ao lado do QR e do botão em telas maiores; em celulares, o layout empilha sem comprimir os metadados.
- **Validações executadas:** `git diff --check`; sem testes, build ou inspeção visual em navegador.
- **Limitações:** a confirmação visual dos breakpoints depende de abrir a página no navegador.
- **Como demonstrar:** abrir os detalhes de um edital com URL oficial em desktop e celular; comparar o bloco de metadados ao lado do QR em desktop e empilhado em tela estreita.

## 2026-11-16 — Compactação e alinhamento do QR nos detalhes

- **Contexto:** foi solicitado reduzir os espaços entre situação e os demais dados, alinhar esse bloco horizontalmente ao QR e deixar o QR um pouco abaixo do título, acima do botão.
- **Solução:** título passou a ocupar a linha superior. Abaixo, metadados compactos ficam à esquerda e QR à direita; o botão permanece logo abaixo do QR. O espaçamento vertical entre os metadados foi reduzido.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** em telas maiores, situação/modalidade/identificador ficam ao lado do QR, com QR abaixo do título e botão abaixo do QR; em telas estreitas, a coluna do QR passa abaixo dos metadados.
- **Validações executadas:** `git diff --check`; sem testes, build ou inspeção visual.
- **Limitações:** layout responsivo não foi conferido no navegador.
- **Como demonstrar:** abrir detalhes de edital com URL oficial e observar o cabeçalho em desktop e celular.

## 2026-11-16 — Correção do cabeçalho dos detalhes do edital

- **Contexto:** o ajuste de alinhamento anterior deixou a composição visual do cabeçalho quebrada.
- **Problema:** o grid aninhado distribuía as colunas de forma rígida e deixava a leitura dos metadados instável.
- **Solução:** substituído por um layout simples: título na primeira linha e, abaixo, metadados e área do QR em colunas flexíveis no desktop; em telas estreitas, a área do QR empilha abaixo dos metadados.
- **Decisões técnicas:** metadados agora usam uma lista semântica `dl` com espaçamento vertical compacto; a área do QR tem largura controlada em desktop.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** situação, modalidade e identificador ficam agrupados e alinhados ao QR à direita, que aparece abaixo do título e acima do botão.
- **Validações executadas:** conferência da estrutura JSX e `git diff --check`; sem teste, build ou inspeção visual.
- **Limitações:** ainda é necessária conferência visual no navegador para validar todos os tamanhos de tela.
- **Como demonstrar:** abrir detalhes de edital com URL oficial em desktop e celular e observar o cabeçalho.

## 2026-11-16 — Aproximação do QR ao bloco de informações

- **Contexto:** a captura mostrou metadados e QR na mesma linha, mas separados por um espaço horizontal excessivo.
- **Solução:** removida a expansão flexível do bloco de metadados em telas maiores; a coluna passa a ocupar apenas o espaço necessário e o QR fica logo ao lado.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** situação, modalidade e identificador ficam agrupados horizontalmente com o QR, sem empurrá-lo para a borda oposta do painel; o botão segue abaixo do QR.
- **Validações executadas:** `git diff --check`; sem inspeção visual no navegador.
- **Limitações:** a confirmação visual ainda depende de recarregar os detalhes no navegador.
- **Como demonstrar:** abrir os detalhes e comparar o espaçamento entre o bloco de informações e o QR.

## 2026-11-16 — Reversão do último ajuste de alinhamento

- **Contexto:** solicitado desfazer os dois ajustes mais recentes de posicionamento do bloco de informações e do QR.
- **Solução:** restaurada a expansão flexível do bloco de metadados, que volta a ocupar a coluna disponível antes do QR.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** layout retorna à distribuição anterior aos últimos ajustes de alinhamento.
- **Validações executadas:** `git diff --check`; sem inspeção visual.
- **Como demonstrar:** recarregar os detalhes de um edital.

## 2026-11-16 — Auditoria de cores do modo analítico

- **Contexto:** foi solicitada uma revisão seção por seção para confirmar que as cores do modo analítico seguem o tema e não herdam cores estáticas da landing page.
- **Escopo revisado:** shell analítico, Visão Geral, Municípios e detalhe municipal, Análise territorial, Comparar resultados, Despesas empenhadas e detalhes, Fornecedores e detalhes, Metas, Relatórios, Metodologia e Qualidade da base.
- **Problema encontrado:** filtros da seção de Fornecedores usavam `bg-white`, uma superfície fixa que ignorava o tema escuro.
- **Solução:** substituído por `bg-card`, que acompanha os tokens de superfície do tema.
- **Resultado da revisão:** não foi encontrado uso ativo de cores da landing page nem literais de laranja em páginas analíticas. Gráficos usam `--chart-*`, `--expense-*` e tokens de categoria; alertas usam tokens semânticos. `--secondary` e `--chart-2` podem aparecer laranja no tema claro por definição da paleta global, e mudam conforme o tema; não são estilos fixos copiados da landing. Classes com cor literal encontradas em `overview-sections.tsx` estão apenas em trechos comentados e não são renderizadas.
- **Arquivos afetados:** `features/analytics/pages/suppliers.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** o painel de filtros de fornecedores usa a superfície do tema em claro e escuro.
- **Validações executadas:** buscas por hex/RGB, cores Tailwind específicas, classes `bg-white` e referências `landing-*` no escopo analítico; `git diff --check`. Sem testes ou inspeção visual.
- **Limitações:** auditoria estática; não foram capturadas telas de cada seção.
- **Como demonstrar:** alternar o tema claro/escuro e visitar a seção de Fornecedores; conferir também gráficos comparativos e a Visão Geral.
- **Complemento da revisão:** a seção de Fornecedores também tinha quatro controles com `bg-gray-100`; eles agora usam `bg-background`. A busca e os seletores preservam contraste conforme o tema claro/escuro.

## 2026-11-16 — Ícones e textos claros na navegação analítica escura

- **Contexto:** foi solicitado aplicar à navegação do modo analítico escuro o mesmo tratamento de cor clara já usado em Oportunidades.
- **Problema:** rótulos e ícones da navegação analítica usavam tons neutros com pouco destaque no tema escuro.
- **Solução:** no modo escuro, rótulos, ícones e estado ativo da navegação usam `--brand`, seguindo a cor de marca clara definida pelo tema e o padrão de Oportunidades.
- **Decisões técnicas:** regra escopada à navegação analítica em `.dark`; não altera cores de texto ou ícones de outras áreas nem força uma cor literal.
- **Arquivos afetados:** `app/globals.css`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** itens e ícones da sidebar ficam mais claros no modo escuro, mantendo a cor de marca configurada.
- **Validações executadas:** revisão do escopo CSS e `git diff --check`; sem inspeção visual ou testes.
- **Limitações:** contraste visual deve ser confirmado na aplicação com os acentos de tema disponíveis.
- **Como demonstrar:** ativar tema escuro e abrir qualquer página de `/analitico`; comparar textos e ícones da sidebar.

## 2026-11-16 — Ajuste de contraste do modo analítico escuro

- **Contexto:** solicitado aproximar a sidebar do tratamento de Oportunidades, clareando seu fundo com moderação, reduzindo o brilho excessivo dos rótulos e melhorando o contraste dos conteúdos das seções.
- **Problema:** a mudança anterior usava `--brand` diretamente em todos os textos da navegação; isso deixou os rótulos muito claros, enquanto textos secundários do conteúdo mantinham o tom padrão mais escuro.
- **Solução:** no escopo escuro analítico, fundo e superfície da sidebar recebem mistura sutil com branco; rótulos usam tom intermediário, ícones usam acento suavizado e textos secundários/ícones de conteúdo ficam mais claros via tokens locais.
- **Decisões técnicas:** todas as cores usam `color-mix` com tokens `--card`, `--brand`, `--muted-foreground` e `--foreground`; estado ativo conserva ênfase temática. Fora do modo escuro analítico, as cores não mudam.
- **Arquivos afetados:** `app/globals.css`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** sidebar ligeiramente mais clara; textos de navegação menos brilhantes; ícones e informações secundárias das seções com contraste maior em tema escuro.
- **Validações executadas:** revisão das regras CSS escopadas e `git diff --check`; sem inspeção visual ou testes.
- **Limitações:** a mistura de cores precisa de confirmação visual com os acentos de tema suportados.
- **Como demonstrar:** ativar tema escuro e percorrer Visão Geral, Municípios, Análise territorial, Comparar, Despesas e Fornecedores, conferindo sidebar, rótulos e ícones.

## 2026-11-16 — Contraste do conteúdo da Visão Geral no tema escuro

- **Contexto:** solicitado aplicar ao conteúdo da Visão Geral o ajuste de contraste do modo escuro.
- **Problema:** a Visão Geral tinha componentes próprios que não usavam as classes de texto compartilhadas, em especial a faixa de período/origem e rótulos dos gráficos.
- **Solução:** textos da faixa de proveniência e rótulos/eixos/legendas auxiliares dos gráficos agora usam o tom secundário clareado do tema; ícones da faixa usam o acento temático suavizado.
- **Decisões técnicas:** regras limitadas à `.analytics-overview` no tema escuro; tokens de texto e superfície principal permanecem intactos.
- **Arquivos afetados:** `app/globals.css`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** período, origem, atualização e rótulos auxiliares dos gráficos ficam mais legíveis sem clarear excessivamente os títulos ou valores principais.
- **Validações executadas:** revisão dos seletores e `git diff --check`; sem inspeção visual ou testes.
- **Limitações:** o contraste final depende de validação visual no navegador.
- **Como demonstrar:** ativar tema escuro e abrir `/analitico`; conferir a faixa de período/origem e os textos dos gráficos.
- **Complemento:** na Visão Geral, títulos de gráficos e indicadores com `text-primary` agora usam `--brand` no tema escuro. Isso evita que acentos escuros de algumas paletas personalizadas reduzam a legibilidade.

## 2026-11-16 — Barras horizontais para elementos de despesas

- **Contexto:** solicitado reorganizar o gráfico de elementos de despesas da Visão Geral.
- **Problema:** a visualização anterior usava barras verticais e abreviações numéricas, dificultando identificar cada despesa.
- **Solução:** o gráfico agora usa barras horizontais, apresenta o nome completo de cada elemento à esquerda e posiciona a escala de valores monetários horizontalmente na parte inferior.
- **Decisões técnicas:** largura proporcional ao maior valor do conjunto; mantida a cor temática por elemento. O valor exato de cada barra também fica disponível em seu rótulo acessível.
- **Arquivos afetados:** `features/analytics/components/overview-sections.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** despesas são identificadas por nome, comparadas em barras horizontais e lidas contra uma escala monetária horizontal sob as barras.
- **Validações executadas:** revisão do componente e `git diff --check`; não foram executados testes, build ou inspeção visual no navegador.
- **Limitações:** a legibilidade final dos nomes longos deve ser conferida na largura real da tela.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar o painel “Elementos de despesas”.

## 2026-11-16 — Ajuste do gráfico de elementos de despesas

- **Contexto:** após a primeira versão das barras horizontais, foi solicitado desfazer a implementação visual própria e conservar o componente de gráfico já usado no projeto, incluindo sua animação.
- **Problema:** a implementação própria não reaproveitava o gráfico animado existente.
- **Solução:** o painel voltou a usar `BarsChart` e `BarChart`, agora configurados na orientação horizontal. O eixo de categorias mostra os nomes completos à esquerda e o eixo de valores monetários fica na horizontal abaixo das barras.
- **Decisões técnicas:** a animação, tooltip e renderização das barras permanecem a cargo do componente compartilhado; a orientação horizontal adapta a posição dos rótulos de categoria e valores nos eixos reutilizados.
- **Arquivos afetados:** `features/analytics/components/overview-sections.tsx`; `features/analytics/components/charts.tsx`; `components/charts/bar-x-axis.tsx`; `components/charts/y-axis.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** no painel “Elementos de despesas”, barras animadas horizontais são identificadas pelo nome e comparadas usando valores no eixo inferior.
- **Validações executadas:** `git diff --check`; sem testes, build ou inspeção visual no navegador.
- **Limitações:** a disposição dos rótulos deve ser conferida visualmente em telas estreitas.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar o painel “Elementos de despesas”.

## 2026-11-16 — Legibilidade do eixo e marcador na animação das despesas

- **Contexto:** solicitado corrigir os rótulos do eixo monetário, que quebravam os sufixos “mi” e “bi”, e recuperar o marcador circular que acompanha a animação do gráfico.
- **Problema:** rótulos do eixo horizontal podiam quebrar entre o número e o sufixo; as barras cresciam sem o ponto visual que marcava a extremidade durante o movimento.
- **Solução:** os rótulos do eixo horizontal agora usam layout flex sem quebra e separam sufixos monetários em unidades próprias. Durante a animação de entrada das barras horizontais, um círculo acompanha a extremidade e desaparece ao final.
- **Decisões técnicas:** marcador é parte da animação compartilhada da barra e só aparece enquanto as barras horizontais estão sendo reveladas; os valores preservam o formatador monetário já usado.
- **Arquivos afetados:** `components/charts/y-axis.tsx`; `components/charts/bar.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** número e sufixo permanecem na mesma linha e cada barra tem um marcador animado transitório durante sua entrada.
- **Validações executadas:** `git diff --check`; sem inspeção visual. A checagem TypeScript foi tentada, mas aponta erros pré-existentes em referências geradas de `.next/types/validator.ts` para `app/perfil` e `app/teste` ausentes.
- **Limitações:** sem confirmação visual em navegador.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar o eixo e a animação no painel “Elementos de despesas”.

## 2026-11-16 — Restauração visível do marcador animado

- **Contexto:** o marcador circular solicitado não aparecia de forma perceptível na animação horizontal.
- **Problema:** o `BarChart` desmontava as barras ao fim de 450 ms, embora a animação de entrada compartilhada dure 1.1 s; isso interrompia a barra e o marcador antes de completarem o movimento.
- **Solução:** o ciclo de revelação foi alinhado à duração de 1.1 s do componente compartilhado. O círculo agora acompanha a extremidade durante o crescimento e usa o fundo do tema com contorno na cor da barra para ficar visível.
- **Decisões técnicas:** duração do ciclo também determina o escalonamento entre categorias, e sua conclusão aguarda o intervalo de entrada escalonada definido pelo gráfico.
- **Arquivos afetados:** `features/analytics/components/charts.tsx`; `components/charts/bar.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** cada barra horizontal completa sua animação, com um marcador circular contrastante percorrendo a barra até a extremidade.
- **Validações executadas:** `git diff --check`; sem teste ou captura visual em navegador.
- **Limitações:** a confirmação visual final depende de abrir a Visão Geral na aplicação.
- **Como demonstrar:** recarregar `/analitico` na Visão Geral e observar a entrada do gráfico “Elementos de despesas”.

## 2026-11-16 — Marcador persistente na ponta das barras

- **Contexto:** o marcador continuava ausente depois do término da animação de entrada.
- **Problema:** a versão anterior renderizava o círculo apenas dentro do componente temporário de animação; ao concluir o ciclo, o gráfico substituía esse componente por uma barra estática sem marcador.
- **Solução:** além de acompanhar a extremidade durante a animação, o círculo agora também é desenhado junto à barra estática no estado final.
- **Decisões técnicas:** marcador final usa a cor da barra, contorno com a cor de fundo do tema e não captura eventos do ponteiro.
- **Arquivos afetados:** `components/charts/bar.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** cada barra horizontal mantém um círculo visível na extremidade após o término da animação.
- **Validações executadas:** `git diff --check`; sem inspeção visual no navegador.
- **Limitações:** aparência não foi confirmada visualmente na aplicação.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar as extremidades das barras no painel “Elementos de despesas”, após a animação.

## 2026-11-16 — Reutilização do marcador compartilhado do gráfico

- **Contexto:** solicitado remover o marcador circular feito especificamente para as barras e usar o marcador original do componente compartilhado.
- **Problema:** o círculo foi desenhado diretamente no componente de barras, duplicando o visual do marcador compartilhado.
- **Solução:** removidos os círculos SVG manuais. A ponta das barras agora reutiliza `StaticSeriesPointMarker`, o componente de marcador já usado nos gráficos; durante a entrada, o mesmo marcador compartilhado acompanha a expansão horizontal.
- **Decisões técnicas:** mantido o componente visual original tanto durante quanto após a animação; o deslocamento animado ocorre no grupo que envolve o marcador.
- **Arquivos afetados:** `components/charts/bar.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** o gráfico usa o marcador compartilhado nas extremidades, sem uma implementação visual de círculo própria.
- **Validações executadas:** `git diff --check`; sem inspeção visual ou testes.
- **Limitações:** a posição durante a animação requer confirmação visual no navegador.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar o marcador no gráfico “Elementos de despesas”.

## 2026-11-16 — Reversão das alterações no gráfico de despesas

- **Contexto:** solicitado desfazer integralmente as mudanças iniciadas pelo pedido de transformar o gráfico de elementos de despesas em barras horizontais.
- **Problema:** as alterações sucessivas no gráfico compartilhado, eixos e marcadores desviaram do comportamento original desejado.
- **Solução:** restauradas as versões anteriores do gráfico de despesas e dos componentes compartilhados de barras e eixos; removidas orientação horizontal, marcadores adicionados e ajustes de eixo feitos para essa visualização.
- **Decisões técnicas:** alterações anteriores da Visão Geral relacionadas ao tema escuro foram preservadas. O histórico cumulativo das solicitações permanece neste arquivo.
- **Arquivos afetados:** `features/analytics/components/overview-sections.tsx`; `features/analytics/components/charts.tsx`; `components/charts/bar-x-axis.tsx`; `components/charts/y-axis.tsx`; `components/charts/bar.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** o gráfico volta à orientação e aos rótulos anteriores às solicitações de barras horizontais; as alterações anteriores de contraste permanecem.
- **Validações executadas:** revisão do diff e `git diff --check`; sem testes ou inspeção visual.
- **Limitações:** não houve confirmação visual no navegador.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e conferir o painel “Elementos de despesas”.

## 2026-11-16 — Barras horizontais com eixo de valores flexível

- **Contexto:** confirmado que o gráfico e seu marcador já estavam presentes; pedido para alterar somente orientação, rótulos e posição dos valores.
- **Problema:** o gráfico de elementos de despesas mostrava barras verticais com códigos numéricos e valores no eixo vertical.
- **Solução:** o gráfico existente agora usa barras horizontais, nomes completos das despesas à esquerda e eixo monetário horizontal na parte inferior. Rótulos como valor e sufixo “mi”/“bi” são agrupados em linha flexível sem quebra.
- **Decisões técnicas:** mantidos o componente `BarsChart`, as barras, a animação e o marcador existentes; foram ajustados somente dados de categoria, orientação e posicionamento dos eixos.
- **Arquivos afetados:** `features/analytics/components/overview-sections.tsx`; `features/analytics/components/charts.tsx`; `components/charts/bar-x-axis.tsx`; `components/charts/y-axis.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** nomes substituem códigos no eixo categórico; valores monetários ficam em uma linha flexível abaixo do gráfico.
- **Validações executadas:** `git diff --check`; sem testes ou inspeção visual no navegador.
- **Limitações:** não houve confirmação visual em telas estreitas.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar o painel “Elementos de despesas”.

## 2026-11-16 — Legenda oculta e nomes curtos em Elementos de despesas

- **Contexto:** solicitado remover a faixa de legenda do card e simplificar as categorias exibidas nas barras horizontais conforme os nomes fornecidos.
- **Problema:** a legenda colorida ocupava espaço no card e os rótulos eram longos ou usavam nomes menos claros.
- **Solução:** a legenda visual foi ocultada somente no card “Elementos de despesas”. As barras usam os rótulos Material de Consumo, Distribuição Gratuita, Serviços Consultivos, Serviços Terceirizados, Serviços de TI, Obras e Instalações e Equipamentos Permanentes.
- **Decisões técnicas:** criado o controle opcional `hideLegend` no `ChartPanel`; os nomes completos continuam na tabela de dados. Mantidos orientação horizontal e eixo de valores flexível na base.
- **Arquivos afetados:** `shared/components/chart-panel.tsx`; `features/analytics/components/overview-sections.tsx`; `features/analytics/components/charts.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** o card não mostra a faixa de legenda sob o título, e cada barra apresenta o nome simplificado correspondente.
- **Validações executadas:** `git diff --check`; sem testes ou inspeção visual no navegador.
- **Limitações:** nomes e layout ainda precisam de confirmação visual na largura real da tela.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e conferir o card “Elementos de despesas”.

## 2026-11-16 — Mais espaço e espessura nas barras de despesas

- **Contexto:** solicitado ampliar o intervalo e a espessura das barras horizontais após remover a legenda do card.
- **Problema:** barras e intervalos estavam compactos para a área disponível no painel.
- **Solução:** altura do gráfico de despesas aumentada para 24rem e preenchimento da escala categórica ajustado para ampliar a distância livre entre barras.
- **Decisões técnicas:** alteração limitada ao gráfico horizontal de despesas; demais gráficos mantêm altura e espaçamentos originais.
- **Arquivos afetados:** `features/analytics/components/overview-sections.tsx`; `features/analytics/components/charts.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** barras de despesas mais espessas com maior espaço visível entre elas.
- **Validações executadas:** `git diff --check`; sem inspeção visual no navegador.
- **Limitações:** dimensões precisam ser confirmadas em diferentes larguras de tela.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e conferir o card “Elementos de despesas”.

## 2026-11-16 — Espessura direta das barras horizontais

- **Contexto:** após o primeiro ajuste de espaçamento, foi informado que a diferença visual não ficou perceptível.
- **Problema:** alterar apenas o preenchimento da escala não controlava diretamente a espessura renderizada da barra.
- **Solução:** o gráfico horizontal agora define 30 px de largura por barra via propriedade `barWidth` do componente compartilhado e reserva 26rem de altura para o painel, criando espaço vertical suficiente entre categorias.
- **Decisões técnicas:** propriedade condicional ao modo horizontal; os gráficos verticais preservam suas dimensões. O marcador original permanece intacto.
- **Arquivos afetados:** `features/analytics/components/overview-sections.tsx`; `features/analytics/components/charts.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** barras horizontais visivelmente mais grossas, separadas por espaços maiores.
- **Validações executadas:** `git diff --check`; sem teste ou inspeção visual no navegador.
- **Limitações:** ajuste visual precisa ser conferido no navegador em diferentes tamanhos de tela.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e comparar as barras no card “Elementos de despesas”.

## 2026-11-16 — Reversão do último ajuste de espessura

- **Contexto:** solicitado desfazer a última alteração de tamanho do gráfico.
- **Solução:** removida a largura fixa de 30 px por barra e restaurada a altura de 24rem usada antes do último ajuste. Orientação horizontal, nomes simplificados, espaçamento configurado anteriormente e marcador foram preservados.
- **Arquivos afetados:** `features/analytics/components/overview-sections.tsx`; `features/analytics/components/charts.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** o painel retorna às dimensões anteriores à última mudança de espessura.
- **Validações executadas:** `git diff --check`; sem inspeção visual.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar o gráfico “Elementos de despesas”.

## 2026-11-16 — Espessura das barras pela escala categórica

- **Contexto:** solicitado aumentar a espessura das barras horizontais sem ampliar as dimensões do gráfico.
- **Análise:** `BarChart` aplica `barGap` como padding da escala categórica; a escala retorna o `bandWidth`, usado por `Bar` como altura de cada barra horizontal.
- **Solução:** reduzido o padding de `0.5` para `0.2` somente na orientação horizontal. Isso aumenta a faixa usada pelas barras e reduz o intervalo vertical livre entre categorias.
- **Decisões técnicas:** alteração feita no parâmetro de dimensionamento da escala; dimensões do container, domínio/escala dos valores, comprimentos proporcionais, rótulos, eixos, cores e animações foram preservados. Gráficos verticais continuam usando seus valores anteriores.
- **Arquivos afetados:** `features/analytics/components/charts.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** barras horizontais mais espessas e mais próximas, sem mudança de tamanho externo do gráfico.
- **Validações executadas:** `git diff --check`; sem teste ou inspeção visual no navegador.
- **Limitações:** aparência deve ser confirmada no navegador.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e conferir “Elementos de despesas”.

## 2026-11-16 — Redução do espaço livre no gráfico horizontal

- **Contexto:** a captura do gráfico mostrou espaço vertical excessivo antes da primeira barra e entre categorias.
- **Solução:** na orientação horizontal, o padding da escala categórica foi reduzido de `0.2` para `0.08` e a margem superior do plot passou de 16 px para 8 px. O intervalo restante mantém separação visual entre barras.
- **Decisões técnicas:** ajustes limitados à orientação horizontal; dimensões externas do gráfico, margens verticais e animações permanecem intactas.
- **Arquivos afetados:** `features/analytics/components/charts.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** menos espaço vazio no início e entre barras, sem que elas fiquem encostadas.
- **Validações executadas:** `git diff --check`; sem inspeção visual no navegador.
- **Limitações:** proporção final deve ser confirmada visualmente na página.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar o gráfico “Elementos de despesas”.

## 2026-11-16 — Marcador original nas barras horizontais

- **Contexto:** solicitado trazer de volta o marcador do gráfico de despesas.
- **Solução:** reutilizado `StaticSeriesPointMarker` na extremidade das barras horizontais. Durante a entrada, o grupo com o marcador acompanha a expansão da barra; após a animação, o mesmo marcador permanece no fim da barra estática.
- **Decisões técnicas:** tempo de revelação horizontal alinhado a 1.1 s, duração da animação compartilhada. Orientação vertical preserva os 450 ms existentes. Espaçamento recente e dimensões do container foram mantidos.
- **Arquivos afetados:** `components/charts/bar.tsx`; `features/analytics/components/charts.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** marcador compartilhado visível na ponta das barras horizontais durante e depois da animação.
- **Validações executadas:** `git diff --check`; sem captura ou inspeção visual no navegador.
- **Limitações:** movimento final precisa de confirmação visual na aplicação.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar a entrada e o estado final das barras em “Elementos de despesas”.

## 2026-11-16 — Reversão da última tentativa de marcador

- **Contexto:** solicitado desfazer a última restauração do marcador no gráfico de despesas.
- **Solução:** removidos o marcador compartilhado adicionado às barras horizontais e o ajuste do tempo de revelação. A configuração de animação voltou a 450 ms.
- **Decisões técnicas:** preservados orientação horizontal, rótulos, espaçamento e dimensões atuais do gráfico.
- **Arquivos afetados:** `components/charts/bar.tsx`; `features/analytics/components/charts.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** gráfico permanece horizontal sem a modificação de marcador introduzida na última tentativa.
- **Validações executadas:** `git diff --check`; sem inspeção visual.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e observar “Elementos de despesas”.

## 2026-11-16 — Marcador original do tooltip em barras horizontais

- **Contexto:** solicitado comparar o gráfico municipal de elementos de despesas e trazer seu marcador para o gráfico horizontal.
- **Análise:** o marcador existente é o `TooltipDot` renderizado por `ChartTooltip`. O gráfico horizontal já fornece posições de valor (`xPositions` e `yPositions`), mas o tooltip escondia os pontos quando a orientação era horizontal.
- **Solução:** removida a restrição de orientação no render do `TooltipDot`; o marcador original agora acompanha a posição do valor também nas barras horizontais ao passar o ponteiro.
- **Decisões técnicas:** reutilizado o mesmo componente, cores, halo e animação spring do tooltip; sem desenhar novos marcadores permanentes ou alterar barras.
- **Arquivos afetados:** `components/charts/tooltip/chart-tooltip.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** ao passar o ponteiro sobre uma barra horizontal, o marcador do tooltip aparece na ponta correspondente e acompanha o valor selecionado.
- **Validações executadas:** `git diff --check`; sem inspeção visual no navegador.
- **Limitações:** comportamento de hover ainda deve ser confirmado visualmente na aplicação.
- **Como demonstrar:** abrir `/analitico` na Visão Geral e mover o ponteiro sobre uma barra em “Elementos de despesas”.

## 2026-11-16 — Orientação horizontal nos demais gráficos de elementos de despesas

- **Contexto:** solicitado aplicar a orientação horizontal do gráfico de despesas da Visão Geral aos outros painéis que exibem elementos de despesas.
- **Problema:** os gráficos de elementos nas páginas de Município, detalhe do fornecedor e Comparar resultados ainda usavam barras verticais.
- **Solução:** os três gráficos passaram à orientação horizontal e usam os nomes simplificados existentes para identificar categorias.
- **Decisões técnicas:** reaproveitado `BarsChart` e seu eixo horizontal compartilhado; os gráficos não relacionados a elementos de despesas não foram alterados.
- **Arquivos afetados:** `features/analytics/pages/municipality-detail.tsx`; `features/analytics/suppliers/detail-page.tsx`; `features/analytics/comparison/results.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** painéis de elementos de despesas nas páginas citadas apresentam categorias no eixo vertical e valores em barras horizontais.
- **Validações executadas:** busca de usos de `BarsChart` em `features/analytics` e `git diff --check`; sem inspeção visual ou testes.
- **Limitações:** os três painéis devem ser conferidos visualmente em seus contextos e larguras responsivas.
- **Como demonstrar:** abrir detalhes de município, detalhe de fornecedor com visualização em barras e a seção de resultados da comparação.

## 2026-11-16 — Remoção da legenda nos demais cards de despesas

- **Contexto:** solicitada a remoção da faixa de legenda colorida, conforme captura de tela.
- **Solução:** a faixa foi ocultada também nos cards de elementos de despesas de Município e Comparar resultados; a Visão Geral já a ocultava.
- **Decisões técnicas:** usado o prop `hideLegend` do `ChartPanel`, preservando os dados da legenda para exportação e demais funcionalidades internas.
- **Arquivos afetados:** `features/analytics/pages/municipality-detail.tsx`; `features/analytics/comparison/results.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** os cards de elementos de despesas não mostram a faixa colorida sob o cabeçalho.
- **Validações executadas:** `git diff --check`; sem inspeção visual no navegador.
- **Limitações:** alterações verificadas no código, sem captura dos painéis.
- **Como demonstrar:** abrir os cards de despesas da Visão Geral, Município e Comparar resultados.

## 2026-11-16 — Cabeçalho da página municipal

- **Contexto:** solicitado remover a ação de voltar à Visão Geral na página de detalhes municipais e alinhar o topo ao padrão das demais páginas.
- **Solução:** removido o botão anterior ao cabeçalho. O `PageHeader` agora inicia a página diretamente, usando o espaçamento padrão compartilhado.
- **Decisões técnicas:** removido também o import de ícone que ficou sem uso; navegação e filtros municipais restantes foram preservados.
- **Arquivos afetados:** `features/analytics/pages/municipality-detail.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** sem a opção “Voltar à visão geral”; título alinhado ao topo como nas outras páginas analíticas.
- **Validações executadas:** `git diff --check`; sem inspeção visual no navegador.
- **Limitações:** alinhamento visual depende de conferência na aplicação.
- **Como demonstrar:** abrir uma página de detalhe em `/analitico/municipios` e comparar o cabeçalho com Municípios, Fornecedores ou Despesas.

## 2026-11-16 — Limite de 10 itens em Despesas e Fornecedores

- **Contexto:** solicitado limitar “despesa e consumidores” a 10 itens por página. Não existe listagem de Consumidores no produto; a listagem correspondente é Fornecedores.
- **Solução:** Despesas e Fornecedores agora solicitam e exibem no máximo 10 registros por página. Removida a seleção de page size maior na lista de Fornecedores.
- **Decisões técnicas:** page size fixo em 10 na leitura e serialização dos filtros; tabelas, intervalos exibidos, total de páginas e navegação usam o mesmo limite. O detalhe de despesas do fornecedor mantém suas opções próprias, por ser outra listagem.
- **Arquivos afetados:** `features/analytics/commitments/types.ts`; `features/analytics/commitments/query.ts`; `features/analytics/pages/expenses.tsx`; `features/analytics/suppliers/types.ts`; `features/analytics/suppliers/query.ts`; `features/analytics/pages/suppliers.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** cada página de Despesas e Fornecedores mostra até 10 linhas e informa intervalos coerentes com a paginação.
- **Validações executadas:** revisão dos usos de page size e `git diff --check`; sem testes ou build.
- **Limitações:** aceitação do limite 10 pelo serviço remoto depende do contrato do endpoint em execução.
- **Como demonstrar:** abrir `/analitico/despesas` e `/analitico/fornecedores`, conferir até 10 registros e navegar para a página seguinte.

## 2026-11-16 — Filtros em uma linha em Despesas e Fornecedores

- **Contexto:** solicitado reunir município, exercício, Mais filtros e pesquisa em uma única linha, deixando a pesquisa na extrema direita.
- **Solução:** os controles das páginas de Despesas e Fornecedores passaram a compartilhar uma grade única em telas largas, na ordem exercício, município, Mais filtros e busca. A busca ocupa a última coluna. Em telas estreitas, a grade empilha os campos para evitar compressão.
- **Decisões técnicas:** reaproveitados os formulários e comportamentos de pesquisa existentes; não houve mudança nos filtros, consultas ou paginação.
- **Arquivos afetados:** `features/analytics/pages/expenses.tsx`; `features/analytics/pages/suppliers.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** em desktop, controles alinhados horizontalmente e campo de pesquisa à direita; em viewport estreito, layout responsivo empilhado.
- **Validações executadas:** `git diff --check`; sem inspeção visual no navegador.
- **Limitações:** distribuição final deve ser verificada em diferentes larguras.
- **Como demonstrar:** abrir `/analitico/despesas` e `/analitico/fornecedores` em desktop e largura móvel.

## 2026-11-16 — Nota de paginação e largura dos filtros

- **Contexto:** solicitado recolocar a pequena nota de limite sob o card de filtros e reduzir a largura do seletor de município comprador nas páginas de Despesas e Fornecedores.
- **Solução:** adicionada a nota de até 10 itens por página logo abaixo de cada card; redistribuídas as colunas da grade para estreitar Município comprador e ampliar a coluna de pesquisa.
- **Decisões técnicas:** layout permanece em uma linha a partir de telas largas, com empilhamento responsivo abaixo do breakpoint.
- **Arquivos afetados:** `features/analytics/pages/expenses.tsx`; `features/analytics/pages/suppliers.tsx`; `docs/branch-updates/ajustes_modo_analitico.md`.
- **Comportamento esperado:** nota de paginação visível sob os filtros e campo municipal menos largo.
- **Validações executadas:** `git diff --check`; sem inspeção visual.
- **Limitações:** largura final precisa de conferência em navegador.
- **Como demonstrar:** abrir as páginas de Despesas e Fornecedores em tela larga.
