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
