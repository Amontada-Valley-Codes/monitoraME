## 5 de novembro de 2026 — Simplificar ordenação dos editais com opções circulares

### Contexto e problema

O menu de filtros pedia uma data específica, tornando a busca mais detalhada do que o necessário para uma consulta simples. O usuário pediu opções rápidas de mais recentes e mais antigas, com seleção imediata por controles circulares.

### Solução e decisões técnicas

A data exata foi substituída por opções de rádio “Mais recentes” e “Mais antigas”. A escolha atualiza a lista imediatamente e ordena pela data de abertura do edital, o campo temporal disponível nos dados demonstrativos. Município, modalidade e situação seguem com checkboxes de seleção múltipla; o critério de publicação oficial continua como checkbox.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx` — adiciona seleção circular da ordenação e remove o campo de data;
- `features/opportunities/app.tsx` — ordena os resultados pela data de abertura, em ordem recente ou antiga;
- `docs/branch-updates/themes_analitico.md` — registra esta simplificação.

### Comportamento esperado

Ao abrir “Mais filtros”, o usuário pode clicar em “Mais recentes” ou “Mais antigas”; a opção marcada aparece com indicador circular e os resultados reordenam imediatamente. Não é necessário preencher uma data.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

A demonstração não possui data de publicação, então a ordenação usa a data de abertura. Para demonstrar, acesse `/oportunidades`, abra “Mais filtros” e alterne as duas opções.
## 5 de novembro de 2026 — Posicionar filtros antes da busca e usar caixas de seleção

### Contexto e problema

O botão de filtros ficava depois do campo de pesquisa, na extremidade direita, e município, modalidade e situação eram escolhidos em listas de seleção. O pedido foi deixar a busca na direita, o filtro imediatamente antes dela e usar checkboxes.

### Solução e decisões técnicas

A busca e o botão de filtros agora formam um grupo alinhado à direita; o filtro aparece antes do campo e mais próximo do centro da tela. Município, modalidade e situação viraram filtros múltiplos por checkbox, mantendo as opções de data específica e link oficial. O estado de filtros e a filtragem da listagem agora trabalham com arrays; opções marcadas dentro de um grupo são combinadas por OU, enquanto grupos diferentes são combinados por E. O conteúdo do menu tem altura máxima e rolagem para listas maiores.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx` — posiciona o grupo e apresenta os filtros com checkbox;
- `features/opportunities/app.tsx` — aplica seleção múltipla por município, modalidade e situação;
- `docs/branch-updates/themes_analitico.md` — registra esta alteração.

### Comportamento esperado

Em telas maiores, a pesquisa fica à direita e o filtro fica logo à esquerda dela, com altura alinhada. No menu, marcar várias cidades, modalidades ou situações restringe os resultados sem exigir uma opção única. Limpar filtros restaura os critérios ao estado inicial.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

A data continua sendo selecionada por calendário, pois representa um dia específico e não uma opção categórica. Para demonstrar, acesse `/oportunidades`, abra “Mais filtros” e marque mais de uma cidade ou modalidade.
## 5 de novembro de 2026 — Usar menu suspenso para os filtros da busca

### Contexto e problema

Os filtros de Encontrar editais abriam um painel lateral, separado da barra de busca, embora fossem usados como refinamento direto daquela pesquisa. O pedido foi trocar esse acesso por um dropdown e posicioná-lo ao lado do campo.

### Solução e decisões técnicas

O painel foi substituído pelo `DropdownMenu` já existente no projeto, sem executar instalação duplicada. O botão “Mais filtros” fica imediatamente à direita da busca, alinhado horizontalmente e com 40 px de altura. O dropdown mantém data, município, modalidade, situação, link oficial, contagem de filtros ativos e as ações de limpar e confirmar. O componente é controlado para que “Ver editais” feche o menu.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx` — troca o Sheet por DropdownMenu e agrupa o campo e o botão de filtros;
- `docs/branch-updates/themes_analitico.md` — registra a alteração.

### Comportamento esperado

Em telas maiores, o menu de filtros aparece ao lado direito do campo, com a mesma altura. Em telas estreitas, a busca e o filtro continuam juntos, com o rótulo do botão oculto para preservar espaço; o ícone e o contador permanecem visíveis.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

O dropdown reutiliza os componentes de UI existentes; portanto, não foi necessário rodar `bunx shadcn add`. Para demonstrar, acesse `/oportunidades` e abra “Mais filtros” ao lado da busca.
## 5 de novembro de 2026 — Ajustar ícones de busca e contraste das ações

### Contexto e problema

Na busca de editais, a lupa aparecia como um botão primário preenchido à direita e o microfone ficava ao lado. Alguns botões e badges sólidos também combinavam `brand` com uma cor de texto que não era o par de contraste definido para todas as variantes de tema.

### Solução e decisões técnicas

A lupa agora fica à esquerda dentro do campo, sem fundo permanente, e usa a cor de marca; o microfone fica à direita e também usa a marca. A ação de busca por ícone permanece disponível sem um bloco de fundo. Botões principais e badges sólidos nas telas de editais agora usam o par `primary`/`primary-foreground`, cujo contraste acompanha cada acento e modo de tema. Ícones informativos permanecem em `brand`.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx` — reposiciona lupa e microfone e tematiza seus estados;
- `features/opportunities/components/matching-filters.tsx` — ajusta o contraste do botão de aplicação;
- `features/opportunities/components/opportunity-card.tsx` — ajusta ícone de localização, selo e ação do edital;
- `features/opportunities/components/opportunity-details.tsx` — corrige o contraste do avatar e ícone de confirmação;
- `features/opportunities/components/opportunity-list-details.tsx` — ajusta o botão de publicação oficial;
- `features/opportunities/components/opportunity-right-panel.tsx` — ajusta o botão de planos;
- `features/opportunities/components/official-link-qr.tsx` — aplica par de contraste temático às ações do PNCP e QR;
- `features/opportunities/components/matching-profile-panel.tsx` — ajusta contraste do ícone de perfil;
- `features/opportunities/matching-page.tsx` — ajusta o contraste do badge demonstrativo;
- `docs/branch-updates/themes_analitico.md` — registra esta alteração.

### Comportamento esperado

O campo mostra lupa sem fundo fixo à esquerda e microfone à direita. Os botões preenchidos usam texto com contraste correspondente à cor do tema, inclusive em acentos roxos e no modo escuro.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

A confirmação visual requer alternar acentos e modo de tema no site. O QR Code mantém sua matriz preta e branca para leitura por câmera. Para demonstrar, abra `/oportunidades` e `/oportunidades/compativeis`, alternando entre claro e escuro.
## 5 de novembro de 2026 — Atualizar o estado ativo da navegação Visão geral

### Contexto e problema

O item de navegação na seção “Visão geral” mantinha o fundo e o texto ativos definidos pelos tokens genéricos da sidebar, sem acompanhar visualmente o acento escolhido para o tema.

### Solução e decisões técnicas

O item ativo agora usa uma superfície suave derivada de `brand` e aplica `brand` ao texto e ao ícone. O estado inativo permanece em `muted-foreground`; hover também usa a marca com baixa opacidade. Todos os estilos usam tokens e acompanham o tema claro, escuro e os acentos selecionáveis.

### Arquivos afetados

- `features/opportunities/components/opportunity-sidebar.tsx` — tematiza texto, ícone, hover e fundo ativo do grupo Visão geral;
- `docs/branch-updates/themes_analitico.md` — registra a alteração.

### Comportamento esperado

Ao acessar “Encontrar editais”, o item ativo da navegação Visão geral fica destacado com a cor de marca atual e contraste apropriado ao tema.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

O destaque ativo depende da rota atual. Para demonstrar, acesse `/oportunidades` e alterne entre os temas claro e escuro.
## 5 de novembro de 2026 — Padronizar ações dos painéis de filtro

### Contexto e problema

Os painéis de filtro tinham botões com alturas e larguras inconsistentes. A ação de limpar ficava visualmente menor e os botões de aplicar dependiam de combinações genéricas de cor que podiam reduzir o contraste em temas escuros.

### Solução e decisões técnicas

Nos painéis de filtros de editais compatíveis e da busca geral, as ações do rodapé agora têm altura mínima igual, ocupam a largura disponível em telas estreitas e dividem o espaço em duas colunas quando há largura suficiente. “Limpar filtros” ganhou largura equivalente à ação principal e usa texto da marca. “Ver editais” usa `brand` e `brand-ink`, que fornece texto claro no tema escuro e contraste adequado conforme o tema ativo.

### Arquivos afetados

- `features/opportunities/components/matching-filters.tsx` — padroniza as ações do painel de compatibilidade;
- `features/opportunities/components/opportunity-search.tsx` — aplica o mesmo padrão ao painel Mais filtros;
- `docs/branch-updates/themes_analitico.md` — documenta a alteração.

### Comportamento esperado

Os botões de limpar e aplicar ficam com alturas e larguras equivalentes. Em painéis estreitos aparecem empilhados e, quando há espaço, lado a lado. O texto de “Ver editais” acompanha `brand-ink` do tema, inclusive claro no modo escuro.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

A distribuição muda responsivamente no breakpoint `sm`. Para demonstrar, abra “Mais filtros” em `/oportunidades/compativeis` e `/oportunidades` e alterne entre temas claro e escuro.
## 5 de novembro de 2026 — Tematizar motivos e ação nos cartões de editais

### Contexto e problema

Na listagem Encontrar editais, os motivos de compatibilidade e o botão “Ver detalhes” ainda usavam a variante `secondary`. O token secundário do tema claro é laranja e não acompanha a cor de acento selecionada, como mostrou a captura enviada.

### Solução e decisões técnicas

Os motivos agora usam fundo suave, borda e texto derivados de `brand`. O botão de detalhes usa `brand` e `brand-ink`. Assim, ambos acompanham as variações de acento e o modo claro/escuro sem alterar as cores semânticas dos status.

### Arquivos afetados

- `features/opportunities/components/opportunity-card.tsx` — atualiza os selos dos motivos e o botão de detalhes;
- `docs/branch-updates/themes_analitico.md` — registra a alteração.

### Comportamento esperado

Na listagem de editais, os selos e o botão passam a refletir o acento ativo em vez do laranja secundário fixo. O fundo suave dos selos preserva contraste e hierarquia visual.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

A confirmação visual requer alternar a cor de acento e o modo do tema no site. Para demonstrar, abra `/oportunidades` e alterne entre os acentos disponíveis.
## 5 de novembro de 2026 — Reorganizar a busca e habilitar Mais filtros

### Contexto e problema

O campo de busca ocupava grande parte do cabeçalho e tinha altura elevada; o botão principal e os ícones de filtro ficavam em outra linha. Além disso, os filtros visuais não alteravam os editais exibidos.

### Solução e decisões técnicas

A barra foi organizada com “Mais filtros” e “Buscar editais” no mesmo nível à esquerda e o campo compacto alinhado à direita em telas maiores. Em telas estreitas, os controles empilham sem perder largura útil. O painel “Mais filtros” oferece data exata de abertura ou encerramento, município, modalidade, situação oficial e opção para exigir link de publicação oficial. Os critérios são aplicados na tela usando os campos disponíveis na oportunidade demonstrativa; qualquer alteração reinicia a paginação. A mensagem vazia agora informa quando nenhum edital corresponde aos critérios escolhidos.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx` — layout da busca e painel interativo Mais filtros;
- `features/opportunities/app.tsx` — estado e aplicação dos filtros à listagem;
- `docs/branch-updates/themes_analitico.md` — histórico cumulativo da branch.

### Comportamento esperado

Na rota `/oportunidades`, a busca fica compacta e à direita em telas maiores. “Mais filtros” abre um painel lateral; selecionar critérios atualiza os editais, zera a página atual e mostra a contagem de filtros ativos. Limpar filtros restaura os resultados sem critérios adicionais.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

A data filtra pela data de abertura ou encerramento exata, pois os dados demonstrativos não fornecem um campo de data de publicação. Para demonstrar, abra `/oportunidades`, teste “Mais filtros” e experimente município, situação e data.
## 5 de novembro de 2026 — Completar a adaptação temática de Encontrar editais

### Contexto e problema

Após diferenciar as superfícies da tela Encontrar editais, ainda havia ações principais usando apenas a cor primária genérica, um fundo secundário nos ícones de anexos e texto branco fixo em um selo de sucesso. Esses elementos não acompanhavam de maneira consistente os acentos de tema disponíveis.

### Solução e decisões técnicas

Os botões principais de busca, acesso ao PNCP, publicação oficial e planos agora usam `brand` com `brand-ink`. O fundo do ícone de anexos usa a marca com transparência. O selo de sucesso mantém o token semântico de sucesso e usa a cor de fundo do tema como texto, retirando o branco fixo. Cores semânticas de aviso e sucesso continuam distintas da marca. O QR Code mantém preto e branco para preservar contraste e leitura por câmera.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx` — botão de busca acompanha a marca;
- `features/opportunities/components/opportunity-details.tsx` — ícones de anexos e texto do selo usam tokens temáticos;
- `features/opportunities/components/opportunity-list-details.tsx` — ação de publicação oficial acompanha a marca;
- `features/opportunities/components/opportunity-right-panel.tsx` — ação de planos acompanha a marca;
- `features/opportunities/components/official-link-qr.tsx` — botões de acesso ao PNCP e QR acompanham a marca;
- `docs/branch-updates/themes_analitico.md` — registra esta atualização da branch.

### Comportamento esperado

A busca, os detalhes completos e a publicação oficial usam o acento de tema ativo em suas ações e ícones destacados. Estados de sucesso e aviso continuam identificáveis por seus tokens próprios, e os componentes seguem adaptando superfícies e texto aos temas claro e escuro.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

O QR Code conserva uma área branca e módulos escuros por requisito de contraste de leitura. Para demonstrar, abra `/oportunidades`, consulte um edital e alterne entre os temas claro e escuro.
## 5 de novembro de 2026 — Aplicar superfícies temáticas em Encontrar editais

### Contexto e problema

A tela de Encontrar editais usava uma superfície uniforme, dificultando distinguir visualmente a área de busca, os controles e os resultados. Alguns elementos de identidade visual também usavam tons secundários ou primários que não acompanhavam a cor de marca ativa.

### Solução e decisões técnicas

A página agora usa um fundo sutil baseado no token `muted`, enquanto a busca, a barra de controles e a lista de resultados usam `card`. O painel lateral acompanha o fundo neutro e seu cartão permanece elevado. O avatar e o selo de compatibilidade usam os tokens `brand` e `brand-ink`, mantendo adaptação automática ao tema claro, escuro e às variações de cor configuradas.

### Arquivos afetados

- `features/opportunities/app.tsx` — distingue a base da página dos resultados;
- `features/opportunities/components/opportunity-search.tsx` — aplica a cor de marca ao avatar da busca;
- `features/opportunities/components/opportunity-card.tsx` — aplica a cor de marca ao selo de compatibilidade;
- `features/opportunities/components/opportunity-right-panel.tsx` — diferencia o fundo lateral do cartão;
- `docs/branch-updates/themes_analitico.md` — registra esta atualização da branch.

### Comportamento esperado

A tela mostra diferentes níveis de superfície sem cores fixas: o fundo fica levemente contrastado, busca e resultados se destacam e os elementos de marca acompanham a configuração ativa em claro e escuro.

### Validações executadas

`git diff --check` foi executado sem apontar erros. Não foram executados lint, TypeScript, testes, build ou inspeção visual no navegador.

### Limitações e demonstração

A validação visual depende da configuração de tema selecionada pelo usuário. Para demonstrar, abra `/oportunidades` e alterne entre os temas claro e escuro.
# Atualizações da branch `themes_analitico`

## 5 de novembro de 2026 — Ajustar margem e rolagem dos detalhes da Lista

### Contexto e problema

A tela de detalhes da Lista ocupava a janela inteira e mostrava um breadcrumb superior. O usuário pediu uma margem uniforme, contexto visual da carteira ao redor e rolagem funcional dentro dos detalhes.

### Solução e decisões técnicas

O diálogo agora tem margem de 1rem nos quatro lados, bordas arredondadas e um fundo externo levemente escurecido (`15%` no tema claro e `25%` no escuro). O breadcrumb foi substituído pelo rótulo simples “Detalhes do edital”. O conteúdo principal e a lateral de acompanhamento usam áreas roláveis com overscroll contido; em telas estreitas, a lateral fica abaixo do conteúdo principal e também pode rolar.

### Arquivos afetados

- `features/opportunities/components/opportunity-list-details.tsx` — define dimensões, margens, rolagem, fundo externo e cabeçalho da tela de detalhes;
- `docs/branch-updates/themes_analitico.md` — registra a atualização desta branch.

### Comportamento esperado

Ao abrir um edital na Lista, a carteira continua parcialmente visível em volta da janela. O cabeçalho permanece fixo dentro da janela e os dados podem ser percorridos nas áreas roláveis.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

A intensidade do fundo externo acompanha os valores de opacidade definidos para claro e escuro. Para demonstrar, abra a Lista em `/oportunidades/salvos?visualizacao=kanban`, selecione um edital e percorra o painel em viewport desktop e estreito.
## 5 de novembro de 2026 — Bloquear o quadro sob a prévia e tematizar indicadores do Kanban

### Contexto e problema

A prévia lateral do Kanban deixava o fundo clicável, permitindo selecionar outro edital enquanto o painel estava aberto. No modo escuro, a camada de fundo também não escurecia a tela. Os pontos das etapas usavam cores fixas.

### Solução e decisões técnicas

A camada de fundo da prévia intercepta cliques enquanto o painel está aberto e fica mais escura no tema escuro. A prévia lateral permanece disponível para cartões do Kanban; a tela de detalhes da Lista não é afetada. Os indicadores das etapas usam agora `bg-brand`, `bg-warning` e `bg-success`, tokens que seguem as cores definidas para os temas e estados. O contorno de foco dos cartões também usa o token `brand`.

### Arquivos afetados

- `features/opportunities/components/kanban-opportunity-preview.tsx` — bloqueia cliques no quadro de fundo e escurece a camada no modo escuro;
- `components/shadcn-studio/kanban/kanban-04.tsx` — troca cores fixas dos pontos de etapa e do contorno de foco por tokens;
- `docs/branch-updates/themes_analitico.md` — registra a alteração desta branch.

### Comportamento esperado

Com a prévia aberta, cliques fora dela não selecionam outro cartão; o usuário fecha a prévia ou pressiona Escape para voltar ao quadro. O fundo fica visivelmente mais escuro no modo escuro, os pontos das etapas acompanham os tokens do tema e de status, e o foco dos cartões acompanha a marca.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

A camada bloqueia interação por ponteiro; o painel mantém seu comportamento atual de foco e fechamento por Escape. Para demonstrar, abra o Kanban, abra uma prévia e tente clicar em outro cartão antes de fechá-la; repita no modo escuro.
## 5 de novembro de 2026 — Abrir tela de detalhes ao selecionar um edital na Lista

### Contexto e problema

A alternância Lista/Kanban já exibia oportunidades agrupadas por etapa, mas selecionar uma linha reutilizava a prévia lateral do Kanban. A visualização em lista precisava de uma tela ampla para ler os dados do edital e seu acompanhamento.

### Solução e decisões técnicas

A abertura da lista agora usa um diálogo em tela cheia inspirado na organização da captura: cabeçalho com caminho e título, conteúdo principal com descrição, dados oficiais e compatibilidade, e painel lateral com etapa do Kanban, situação oficial, link da publicação e ação para salvar/remover. Foram usados somente campos existentes no tipo `Opportunity`; não foram criados comentários, responsáveis ou prioridades inexistentes. A seleção de etapa atualiza o mesmo pipeline compartilhado. O Kanban continua abrindo sua prévia lateral original.

### Arquivos afetados

- `features/opportunities/components/opportunity-list-details.tsx` — cria a tela de detalhes em tela cheia para a Lista;
- `components/shadcn-studio/kanban/kanban-04.tsx` — separa seleção de Lista da prévia lateral do Kanban e conecta a tela de detalhes;
- `docs/branch-updates/themes_analitico.md` — registra a alteração desta branch.

### Comportamento esperado

Clicar em um edital na Lista abre a tela completa; clicar em um cartão no Kanban mantém o painel lateral atual. Alterar a etapa na tela de Lista atualiza o pipeline compartilhado. Fechar o diálogo ou remover o edital dos salvos encerra a tela.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

O painel usa apenas informações já disponíveis para a oportunidade; link oficial aparece somente quando informado. Abra `/oportunidades/salvos?visualizacao=kanban`, selecione Lista e clique em uma oportunidade; depois volte ao Kanban e confirme que o painel lateral original continua.
## 5 de novembro de 2026 — Alternar entre lista e Kanban na carteira

### Contexto e problema

A visualização Kanban da carteira mostrava oportunidades salvas somente como cartões em colunas. Não havia uma leitura compacta, organizada por etapa, semelhante a uma lista de atividades.

### Solução e decisões técnicas

Foi adicionado um seletor segmentado com botões Lista e Kanban ao componente da carteira. A lista agrupa os mesmos registros por etapa do pipeline, exibe contagem, título, órgão, município, modalidade e data de abertura. Selecionar uma linha abre a prévia existente da oportunidade; o quadro mantém o comportamento de arrastar cartões entre etapas. A seleção da visualização é local à tela e inicia em Kanban ao abrir a rota.

### Arquivos afetados

- `components/shadcn-studio/kanban/kanban-04.tsx` — implementa seletor e lista agrupada reutilizando pipeline e prévia;
- `docs/branch-updates/themes_analitico.md` — registra a alteração desta branch.

### Comportamento esperado

Em `/oportunidades/salvos?visualizacao=kanban`, os controles Lista e Kanban alternam a apresentação sem alterar a etapa dos registros. A lista é responsiva, navegável por teclado e apresenta uma mensagem nas etapas vazias.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

A preferência da visualização não é persistida após sair ou recarregar a rota. Abra `/oportunidades/salvos?visualizacao=kanban`, clique em Lista para ver os grupos e em Kanban para voltar ao quadro.
## 5 de novembro de 2026 — Unificar cores dos ícones da Central de notificações

### Contexto e problema

Ícones de notificações usavam fundos distintos conforme tipo ou gravidade, alternando entre superfícies neutras, amarelas e vermelhas. Isso impedia que todos acompanhassem a cor do tema da mesma forma.

### Solução e decisões técnicas

Os contêineres de ícone na lista, no aviso compacto e no detalhe agora usam `bg-brand/10 text-brand`. O ícone continua variando conforme o tipo da notificação, mas cor e fundo acompanham sempre o tema ativo. A gravidade crítica permanece comunicada por badge, texto e borda de alerta sem depender da cor do ícone.

### Arquivos afetados

- `features/opportunities/components/notification-item.tsx` — unifica fundos e cor dos ícones nos itens completos e compactos;
- `features/opportunities/notifications-page.tsx` — aplica o mesmo estilo aos ícones da lista central;
- `features/opportunities/notification-detail-page.tsx` — aplica o mesmo estilo ao resumo do detalhe;
- `docs/branch-updates/themes_analitico.md` — registra a alteração desta branch.

### Comportamento esperado

Todos os ícones da Central compartilham superfície e cor base derivadas de `--brand`, em qualquer tema ou tipo de notificação. A indicação de gravidade crítica continua visível por elementos próprios de status.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

O tom segue os valores do token `--brand` do tema. Para demonstrar, abra `/oportunidades/notificacoes`, confira também o aviso compacto e abra uma notificação para ver o detalhe.
## 5 de novembro de 2026 — Harmonizar as cores das áreas de Oportunidades e Perfil

### Contexto e problema

A revisão das telas de Oportunidades identificou ícones, textos de destaque e superfícies que ainda usavam diretamente `--primary`. No tema escuro violeta, esse token mantém um tom mais fechado e alguns elementos de perfil, notificações, detalhes, calendário e kanban ficavam menos visíveis que os destaques já corrigidos.

### Solução e decisões técnicas

As cores de destaque textual, ícones, bordas e superfícies informativas foram migradas para os tokens `--brand` e `--brand-ink`, que têm versões mais claras no modo escuro e continuam ligados à cor escolhida no tema claro. Isso cobre busca, filtros, cards, detalhes, notificações, seleção de datas, agenda, kanban, carteira e perfil da empresa. Fundos de identidade e cartões coloridos usam `brand-ink` no texto. Cores semânticas de sucesso, alerta, erro e prazo vencido foram mantidas.

### Arquivos afetados

- `app/globals.css` — a sidebar de Oportunidades usa a marca nos ícones e itens ativos;
- `features/opportunities/matching-page.tsx`, `components/matching-filters.tsx`, `components/matching-opportunity-card.tsx`, `components/matching-profile-panel.tsx`, `components/opportunity-details.tsx`, `components/opportunity-feed-header.tsx` e `components/opportunity-search.tsx` — adequam busca, filtros, cards, detalhe e cabeçalho;
- `features/opportunities/notification-detail-page.tsx`, `notifications-page.tsx`, `components/notification-item.tsx` e `components/notification-bell.tsx` — adequam ícones, rótulos ativos, indicadores e contagens de notificação;
- `features/opportunities/saved-opportunities-workspace.tsx`, `components/calendar-day-sidebar.tsx`, `components/portfolio-controls.tsx`, `components/portfolio-views.tsx` e `components/save-opportunity-button.tsx` — adequam agenda, kanban, carteira e estado de salvamento;
- `features/opportunities/components/opportunity-sidebar.tsx` — adequa cores da navegação e dos painéis de voz e identidade;
- `features/profile/app.tsx`, `components/company-access-card.tsx`, `components/company-cadastral-card.tsx`, `components/company-location-card.tsx`, `components/company-preferences-card.tsx`, `components/edit-cnaes-modal.tsx`, `components/edit-municipios-modal.tsx`, `components/profile-header.tsx`, `components/profile-section-navigation.tsx` e `components/saved-opportunities-history.tsx` — adequam ícones, navegação e destaques do perfil;
- `docs/branch-updates/themes_analitico.md` — registra esta revisão cumulativa da branch.

### Comportamento esperado

Elementos de marca ficam mais claros e legíveis no tema escuro e seguem a cor do tema ativo. Texto neutro continua neutro; estados semânticos continuam distinguíveis por suas cores próprias e rótulos.

### Validações executadas

Busca de tokens antigos nas áreas revisadas — nenhuma ocorrência residual de `bg-primary`, `text-primary`, `border-primary`, `ring-primary` ou gradientes `*-primary`, exceto a borda de contraste `border-primary-foreground` do controle QR. `git diff --check` passou. Lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

A aparência de cada destaque acompanha o `--brand` definido pelo tema. Para demonstrar, alterne os temas claro e escuro e visite `/oportunidades`, `/oportunidades/compativeis`, `/oportunidades/carteira`, `/oportunidades/salvos?visualizacao=calendar`, `/oportunidades/salvos?visualizacao=kanban`, `/oportunidades/perfil` e `/oportunidades/notificacoes`.
## 5 de novembro de 2026 — Suavizar o título da página de editais compatíveis

### Contexto e problema

O título da página tinha tamanho e peso elevados e contraste visual forte, competindo com a busca e os cards de conteúdo.

### Solução e decisões técnicas

A instância do cabeçalho na página de editais compatíveis reduz o título para 20 px, usa peso semibold e aplica `text-foreground/85`. O token preserva a adaptação aos temas claro e escuro e mantém a hierarquia sobre a descrição.

### Arquivos afetados

- `features/opportunities/matching-page.tsx` — ajusta tamanho, peso e tom do título somente nesta página;
- `docs/branch-updates/themes_analitico.md` — registra a alteração da branch.

### Comportamento esperado

O título mantém destaque sem dominar a página e acompanha o tema selecionado.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

O cabeçalho segue oculto em telas menores que `sm`, conforme comportamento anterior. Para demonstrar, abra `/oportunidades/compativeis` em viewport desktop.
## 5 de novembro de 2026 — Adaptar cards de resumo ao tema

### Contexto e problema

Os cards de resumo da página de editais compatíveis usavam uma combinação de superfícies que não dava o mesmo destaque aos ícones nos temas disponíveis, especialmente no modo escuro.

### Solução e decisões técnicas

Os ícones de ambos os cards usam o token `text-brand`, com uma superfície `bg-primary/10`. Os dois cards usam a mesma superfície `bg-card` e borda `border-border`. Apenas os ícones mantêm fundo primário suave e cor `text-brand`. Textos continuam usando tokens de primeiro plano e texto secundário.

### Arquivos afetados

- `features/opportunities/matching-page.tsx` — aplica superfícies e cores semânticas aos cards e ícones de resumo;
- `docs/branch-updates/themes_analitico.md` — registra a alteração da branch.

### Comportamento esperado

Os dois cards de resumo têm a mesma cor de superfície em modo claro e escuro, com ícones destacados pela cor da marca.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

A tonalidade acompanha os tokens `--primary` e `--brand`. Para demonstrar, abra `/oportunidades/compativeis` e alterne entre os temas claro e escuro.
## 5 de novembro de 2026 — Clarear o botão Mais filtros

### Contexto e problema

O botão Mais filtros já mostrava o ícone com o tom claro da marca, mas o texto herdava a cor padrão do botão e permanecia mais escuro, inclusive quando havia filtros ativos.

### Solução e decisões técnicas

O token `text-brand` foi aplicado ao botão inteiro e a cor `text-primary` foi removida do estado com filtros ativos. Ícone e rótulo agora compartilham a cor de marca clara, preservando fundo e borda de estado.

### Arquivos afetados

- `features/opportunities/components/matching-filters.tsx` — aplica a cor de marca ao texto e ícone de Mais filtros;
- `docs/branch-updates/themes_analitico.md` — registra a alteração da branch.

### Comportamento esperado

No tema escuro, ícone e texto de Mais filtros usam o tom mais claro da marca, com ou sem filtros ativos.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

O tom acompanha o token `--brand` do tema. Para demonstrar, abra `/oportunidades/compativeis` no tema escuro e observe o botão com zero e com filtros ativos.
## 5 de novembro de 2026 — Clarear ícones e seleção ativa da sidebar de Oportunidades

### Contexto e problema

A sidebar de Oportunidades tinha uma regra global própria que forçava ícones e rótulos ativos a usar `--primary`. No tema escuro violeta, isso mantinha esses elementos no roxo fechado e anulava o tom mais claro usado nos ícones da página de editais compatíveis.

### Solução e decisões técnicas

A regra específica de `.opportunity-navigation` agora usa `--brand` para os ícones e para o texto ativo dos itens, token que oferece variantes claras no tema escuro. Os botões e fundos de identidade continuam usando `--primary`. Os destaques de ícones no painel de voz também passaram para `text-brand`.

### Arquivos afetados

- `app/globals.css` — usa o token de marca nos ícones e rótulos ativos da sidebar de Oportunidades;
- `features/opportunities/components/opportunity-sidebar.tsx` — aplica o tom de marca aos destaques do painel e da busca por voz;
- `docs/branch-updates/themes_analitico.md` — registra a mudança desta branch.

### Comportamento esperado

Ícones de navegação e texto do item ativo ficam mais claros no tema escuro e seguem a cor de marca do tema. Fundos de botões primários mantêm sua cor atual.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

A aparência depende do token `--brand` do tema ativo. Para demonstrar, selecione o tema violeta, ative o modo escuro e navegue pela sidebar de Oportunidades, incluindo o painel de voz.
## 5 de novembro de 2026 — Clarear ícones de destaque no tema escuro

### Contexto e problema

No tema escuro violeta, os ícones com `text-primary` usavam o mesmo roxo mais fechado do fundo dos botões primários, ficando difíceis de distinguir sobre superfícies escuras.

### Solução e decisões técnicas

Os ícones de destaque da seção Editais compatíveis passaram a usar `text-brand`. O token `--brand` já tem variantes claras por tema escuro, incluindo `#a78bfa` para violeta, enquanto o fundo dos botões continua usando `--primary`. Assim, os ícones ganham contraste sem alterar os botões.

### Arquivos afetados

- `features/opportunities/matching-page.tsx` — aplica o token de marca ao ícone de busca e ao resumo;
- `features/opportunities/components/matching-filters.tsx` — aplica o token de marca aos ícones de filtro;
- `features/opportunities/components/matching-opportunity-card.tsx` — aplica o token de marca aos ícones dos cards;
- `docs/branch-updates/themes_analitico.md` — registra a decisão e o comportamento.

### Comportamento esperado

Ícones de destaque ficam mais claros no tema escuro e continuam seguindo a cor da marca definida pelo tema. A cor dos botões primários não muda.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

O resultado depende dos tokens `--brand` de cada tema. Para demonstrar, selecione tema violeta, ative o modo escuro e abra `/oportunidades/compativeis`.
## 5 de novembro de 2026 — Aplicar tema ao badge de dados demonstrativos

### Contexto e problema

O badge que identifica dados demonstrativos usava um fundo neutro e não refletia a cor de destaque escolhida para o tema.

### Solução e decisões técnicas

O badge agora usa `bg-primary` e `text-primary-foreground`, tokens semânticos que acompanham o tema ativo e mantêm contraste apropriado. A variante padrão do componente Badge também usa esses tokens.

### Arquivos afetados

- `features/opportunities/matching-page.tsx` — aplica os tokens do tema ao badge de dados demonstrativos;
- `docs/branch-updates/themes_analitico.md` — registra a alteração desta branch.

### Comportamento esperado

O fundo do badge acompanha a cor primária do tema ativo e o texto mantém a cor de contraste definida para essa superfície.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

A tonalidade depende do tema selecionado. Para demonstrar, abra `/oportunidades/compativeis` e alterne a cor do tema.
## 5 de novembro de 2026 — Alinhar ícones de editais compatíveis ao tema

### Contexto e problema

Os ícones da busca, dos filtros e dos cards de editais herdavam cores de texto ou cores de status, então não acompanhavam de forma consistente a cor de destaque selecionada no tema.

### Solução e decisões técnicas

Os ícones de navegação e metadados da seção passaram a usar `text-primary`. Os ícones dentro de botões mantêm a cor herdada do controle, que já usa os tokens do tema. Indicadores de ação e seleção também acompanham a cor de destaque.

### Arquivos afetados

- `features/opportunities/matching-page.tsx` — colore o ícone da busca pelo token primário;
- `features/opportunities/components/matching-filters.tsx` — tematiza ícones do acionador e dos campos de filtros;
- `features/opportunities/components/matching-opportunity-card.tsx` — tematiza ícones de localização, prazo, confiança e motivos;
- `docs/branch-updates/themes_analitico.md` — registra a mudança desta branch.

### Comportamento esperado

Os ícones da seção usam as cores semânticas do tema ativo e mantêm contraste com fundos e controles.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

A tonalidade depende do valor de `--primary` no tema escolhido. Para demonstrar, abra `/oportunidades/compativeis`, alterne o tema e observe os ícones da busca, filtros e cards.
## 5 de novembro de 2026 — Dar contraste suave aos cards de editais compatíveis

### Contexto e problema

Os cards individuais de editais usavam o mesmo token de fundo do contêiner da lista, reduzindo a distinção visual entre os níveis.

### Solução e decisões técnicas

O fundo dos cards passou de `bg-card` para `bg-muted`. O token `muted` fornece uma superfície discretamente mais escura no tema claro e acompanha os valores definidos para os demais temas, sem introduzir cores fixas.

### Arquivos afetados

- `features/opportunities/components/matching-opportunity-card.tsx` — aplica a superfície `bg-muted` aos cards;
- `docs/branch-updates/themes_analitico.md` — registra a alteração desta branch.

### Comportamento esperado

Cada card fica ligeiramente mais escuro que o contêiner da lista e continua legível nos temas disponíveis.

### Validações executadas

Revisão do diff e `git diff --check`; lint, TypeScript, testes, build e inspeção visual no navegador não foram executados.

### Limitações e demonstração

A intensidade da diferença depende dos tokens do tema ativo. Para demonstrar, abra `/oportunidades/compativeis` e compare o fundo dos cards com a superfície externa da lista.
## 5 de novembro de 2026 — Corrigir contorno da busca de editais compatíveis

### Contexto e problema

Na página de editais compatíveis, o campo de pesquisa apresentava um contorno irregular porque o contêiner e o componente `Input` desenhavam bordas e estados de foco independentes.

### Solução e decisões técnicas

O contêiner da busca é responsável pela borda e pelo indicador de foco. O componente compartilhado `Input` foi mantido para preservar seus atributos e integração com Base UI. Nesta instância, classes locais removem sua borda, raio, anel e fundo próprios, deixando o contêiner externo como único contorno. Nenhuma regra global foi encontrada que adicionasse uma segunda borda.

### Arquivos afetados

- `features/opportunities/matching-page.tsx` — mantém o componente `Input`, removendo seus estilos de contorno locais para centralizar borda e foco no contêiner externo;
- `docs/branch-updates/themes_analitico.md` — registra a correção desta branch.

### Comportamento esperado

O campo de pesquisa exibe uma borda uniforme em repouso e um foco destacado ao receber teclado ou clique, sem bordas sobrepostas.

### Validações executadas

Revisão do diff; lint, TypeScript, testes e build não foram executados nesta alteração visual.

### Limitações e demonstração

Não há alteração no comportamento da busca. Para demonstrar, abra `/oportunidades/compativeis`, observe o contorno do campo e navegue até ele com Tab para conferir o foco.
## 4 de novembro de 2026 — Adaptação das telas aos temas e cores de destaque

### Contexto e problema

A branch reúne uma rodada de ajustes de aparência e consistência entre as áreas analítica e de oportunidades. Antes das mudanças, algumas telas mantinham azuis e fundos fixos, elementos de gráficos tinham uma paleta limitada, e estados de navegação, ícones e anotações nem sempre acompanhavam o tema selecionado. Também havia uma divergência de hidratação ao verificar acesso municipal e o painel de filtros de despesas não rolava corretamente em alturas menores.

### Solução e decisões técnicas

As telas reutilizam os tokens semânticos de tema já disponíveis — como `--primary`, `--background`, `--card`, `--muted`, `--border`, `--foreground` e seus equivalentes de ícone — em vez de criar cores fixas para cada componente. A cor de destaque selecionada passa a orientar títulos e ícones analíticos, navegação de Oportunidades, superfícies de filtros e anotações da Agenda.

Os gráficos usam uma escala de até nove séries, com variantes para o modo escuro. A exportação/cópia de gráfico consulta as cores computadas do tema ativo. Cores categóricas de status, porte, origem e despesas continuam separadas quando representam informações distintas.

O item ativo da sidebar de Oportunidades recebe um fundo preenchido mais claro, texto e ícone na cor do tema e alinhamento vertical equilibrado. A anotação da Agenda usa o fundo primário e texto de contraste, com ícones temáticos nos detalhes. O painel de filtros de despesas recebe uma área interna rolável. A tela de fornecedores mantém os filtros sem os cards coloridos que foram revertidos após revisão.

A escolha de temas foi exposta no menu do usuário. A verificação de acesso municipal aguarda a hidratação do cliente antes de decidir qual conteúdo renderizar, evitando divergência entre HTML do servidor e do cliente.

### Arquivos afetados

- `app/globals.css` — consolida aliases semânticos, cores de ícones, superfícies analíticas e estados temáticos da sidebar de Oportunidades;
- `shared/layout/app-shell.tsx` — disponibiliza personalização de tema no menu do usuário e mantém a estrutura do shell analítico;
- `shared/auth/auth-gate.tsx` — estabiliza a renderização inicial da verificação de acesso;
- `shared/components/copy-chart-button.tsx` e `shared/components/kpi-card.tsx` — adaptam exportação de gráficos e indicadores aos tokens;
- `components/charts/chart-context.tsx`, `components/charts/pattern-preset.tsx`, `components/charts/pie-context.tsx`, `components/charts/tooltip/date-ticker.tsx`, `components/charts/tooltip/tooltip-box.tsx` e `components/ui/chart.tsx` — ampliam e tematizam cores, marcadores e tooltips dos gráficos;
- `features/analytics/commitments/detail-page.tsx`, `features/analytics/commitments/table.tsx`, `features/analytics/comparison/results.tsx`, `features/analytics/components/global-filters.tsx`, `features/analytics/components/overview-filters.tsx`, `features/analytics/components/page-header.tsx`, `features/analytics/components/tce-municipality-select.tsx`, `features/analytics/pages/compare.tsx`, `dashboard.tsx`, `expense-detail.tsx`, `expenses.tsx`, `goals.tsx`, `methodology.tsx`, `municipality-detail.tsx`, `supplier-detail.tsx` e `suppliers.tsx` — alinham títulos, filtros, ícones, superfícies e rolagem às cores semânticas;
- `features/opportunities/components/opportunity-sidebar.tsx` — aplica a cor do tema e o estado preenchido à seção ativa, com espaçamento vertical simétrico;
- `features/opportunities/saved-opportunities-workspace.tsx` — tematiza a anotação da Agenda e seus ícones;
- `features/subscriptions/components/profile-choice.tsx` — preserva a apresentação da escolha de perfil;
- `docs/branch-updates/develop.md` — mantém os registros de mudanças de tema já feitos durante esta rodada;
- `docs/branch-updates/themes_analitico.md` — mantém este resumo cumulativo da branch.

### Comportamento esperado

Ao alternar claro/escuro e a cor de destaque, títulos, ícones, filtros, indicadores, navegação e anotações acompanham os tokens ativos. A rota atual de Oportunidades fica identificável pelo fundo preenchido e pelo texto temático. Gráficos e tooltips mantêm contraste e categorias distintas. O painel de filtros de despesas permite rolagem interna em telas menores.

### Validações e limitações

`npm.cmd run lint` passou sem erros, com dois avisos preexistentes de imports não utilizados em `features/profile/components/profile-section-navigation.tsx`. ESLint dos arquivos de Oportunidades ajustados também passou. `npm.cmd run build` passou, incluindo compilação Next.js, checagem TypeScript e geração de 65 páginas. `git diff --check` passou. Não foi feita inspeção visual em navegador nem revisão de todas as combinações de tema.

### Como demonstrar

Abrir o menu do usuário e alternar modo e cor de destaque. Conferir títulos, filtros, indicadores e gráficos no Analítico; testar a rolagem dos filtros de despesas; navegar entre seções de Oportunidades e observar o item ativo; criar/abrir uma anotação na Agenda e conferir fundo, texto e ícones.

## 2026-11-12 — Exportação da visualização ativa dos gráficos e tabelas

- **Contexto e problema:** os painéis analíticos permitiam exportar apenas no modo gráfico. A cópia PNG anterior reconstruía somente o SVG e acrescentava uma tabela sintética, sem capturar o título e o restante do card.
- **Solução:** o `ChartPanel` mantém o botão de exportação nos modos gráfico e tabela e fornece como alvo de captura somente o próprio card. `html-to-image` gera PNG em resolução ampliada; controles de interação são filtrados durante a captura. O PNG é copiado com `ClipboardItem` quando permitido e baixado como alternativa se a Clipboard API estiver indisponível ou bloquear a operação.
- **Decisões técnicas:** o mecanismo fica no componente compartilhado e cobre os painéis que já usam `ChartPanel`, preservando o estado de alternância e os dados/formatadores existentes. CSV, Excel e PDF seguem recebendo as mesmas linhas do painel. A biblioteca visx não foi alterada.
- **Arquivos afetados:** `package.json`, `bun.lock`, `shared/components/chart-panel.tsx`, `shared/components/copy-chart-button.tsx`.
- **Comportamento esperado:** a imagem inclui título, legenda e somente o gráfico ou tabela ativo, sem botões de interação nem conteúdo externo ao card. Em falha de permissão da área de transferência, o PNG é baixado e uma mensagem informa a alternativa.
- **Validações executadas:** `bunx eslint shared/components/chart-panel.tsx shared/components/copy-chart-button.tsx` e `bunx tsc --noEmit` passaram. A colagem em outro aplicativo não foi validada nesta sessão porque não havia navegador interativo disponível.
- **Limitações:** o PNG representa o conteúdo renderizado no momento; dados além da área com rolagem horizontal podem exigir ajuste do viewport do card. A Clipboard API exige contexto seguro e permissão do navegador.
- **Como demonstrar:** abrir `/analitico`, copiar imagem no modo gráfico; alternar para tabela e repetir. Em navegador que bloquear a clipboard, confirmar o download do arquivo PNG.

## 2026-11-12 — Captura integral da tabela em PNG

- **Contexto e problema:** a primeira captura do card respeitava as dimensões visíveis do wrapper de tabela (`overflow-x-auto`), mostrando barras de rolagem e cortando colunas/linhas.
- **Solução:** antes de gerar o PNG, o componente clona temporariamente o card para um host fora da tela. Na cópia, remove controles de interação, expande wrappers de tabela, remove overflow e limites de tamanho, mede `scrollWidth`, `scrollHeight`, `clientWidth` e `clientHeight`, e passa largura/altura integrais para `html-to-image`. A cópia é removida após a geração, inclusive em caso de erro; a interface original não é modificada.
- **Dados:** a tabela compartilhada renderiza todas as linhas recebidas via `.map()`, sem virtualização. O card mantém os dados originais e formatados, sem gerar linhas paralelas.
- **Arquivos afetados:** `shared/components/copy-chart-button.tsx` e este registro.
- **Validações executadas:** ESLint, `tsc --noEmit` e `git diff --check` passaram.
- **Validação manual pendente:** não foi possível abrir `/analitico` nem colar no Paint nesta sessão. Portanto, a contagem visual de 12 linhas, a ausência de barras no PNG e a exportação comparativa do gráfico ainda precisam ser confirmadas em navegador.
- **Como demonstrar:** em `/analitico`, escolha tabela e copie PNG; confira todas as 12 linhas, todas as colunas e ausência de barras no Paint. Repita no modo gráfico para confirmar que os eixos e séries continuam visíveis.

## 2026-11-12 — Regressão de SVG na exportação PNG

- **Causa identificada:** a preparação anterior aplicava `position: static` e `height: auto` a todos os elementos clonados. O `ParentSize` baseado em `@visx/responsive` mede o gráfico dentro de um filho absolutamente posicionado; alterar essas propriedades quebra a geometria responsiva na cópia e pode produzir SVG sem as formas, embora os textos HTML do card continuem visíveis.
- **Correção:** a cópia temporária preserva posição, altura e layout dos descendentes do gráfico. O SVG clonado recebe largura e altura medidas no SVG original e mantém seu `viewBox`. A expansão de overflow e largura fica restrita aos wrappers da tabela. Fontes e dois frames de layout são aguardados antes da captura; o DOM original não é alterado.
- **Validações executadas:** ESLint, `tsc --noEmit` e `git diff --check` passaram.
- **Validação visual pendente:** não foi possível abrir `/analitico` e colar no Paint neste ambiente. A presença das curvas, pontos e eixos e a integridade da tabela precisam ser verificadas manualmente em browser.

## 2026-11-12 — Corrigir PNG escuro e preservar SVG

- **Evidência e causa:** a imagem enviada nesta revisão aparece inteiramente escura. A versão temporária estava usando `visibility: hidden` no host, propriedade herdada pelos descendentes; por isso o `html-to-image` rasterizava conteúdo oculto. A correção anterior também precisava manter dimensões do SVG responsivo.
- **Correção:** o host usa `opacity: 0` para não aparecer na página, enquanto o card clonado define explicitamente `visibility: visible` e `opacity: 1`. O clone mantém a geometria de layout dos descendentes do visx, dimensões medidas e `viewBox` dos SVGs e recebe estilos computados relevantes para traços, preenchimentos, opacidade, gradientes e texto. A expansão de overflow continua restrita aos wrappers da tabela.
- **Validações automatizadas:** ESLint, `tsc --noEmit` e `git diff --check` passaram.
- **Validação visual:** a captura e colagem em Paint ainda não foram executadas neste ambiente; o resultado visual precisa ser confirmado no navegador.

## 2026-11-12 — Diagnóstico e estratégia de captura PNG

- **Causas anteriores identificadas:** a expansão genérica alterava o layout dos descendentes responsivos do visx; depois, a árvore SVG clonada não mantinha confiavelmente as referências a `clipPath`, `mask` e gradientes. A captura posterior também passou por host temporário, o que tornou difícil observar falhas de composição.
- **Estratégia atual:** no modo gráfico, cada SVG original do card é convertido diretamente com `html-to-image.toPng`, usando sua largura/altura medidas, e inserido como imagem PNG no card temporário. Assim as definições SVG são rasterizadas antes da composição HTML. No modo tabela, a cópia temporária remove limites de overflow somente dos wrappers de tabela e mede as dimensões expandidas. O DOM original permanece intocado.
- **Diagnósticos adicionados:** validação da referência e das dimensões; confirmação da existência e geometria dos SVGs; verificação do resultado `data:image/png`; dimensões finais da composição; MIME/tamanho do Blob e assinatura binária PNG antes de ClipboardItem. Erros detalhados vão ao console e uma mensagem compreensível é exibida ao usuário.
- **Validações executadas:** ESLint, `tsc --noEmit` e `git diff --check` passaram.
- **Teste visual não executado:** este workspace não tem navegador, Playwright ou Puppeteer instalados/disponíveis. Não foi possível abrir `/analitico` nem colar no Paint; a fidelidade final do gráfico/tabela ainda depende dessa validação visual.

## 2026-11-12 — Remover artefatos do PNG do gráfico

- **Evidência:** a imagem de revisão mostrava corretamente as curvas e os marcadores, mas também exibia ícones de interação sob os eixos e um grande espaço escuro abaixo da área do plot.
- **Causa:** a composição conservava o wrapper clonado do gráfico com altura fixa e conteúdo interno e, em seguida, acrescentava a imagem rasterizada do SVG. Isso duplicava a estrutura e preservava espaço sem conteúdo útil.
- **Correção:** a exportação gráfica limpa o wrapper clonado antes de inserir a rasterização do SVG original. O wrapper passa a usar a largura e a soma das alturas medidas dos SVGs. Os botões de informação, alternância e ação são filtrados da cópia. Tabela continua usando sua expansão isolada.
- **Validações:** ESLint, `tsc --noEmit` e `git diff --check` passaram. Não foi possível repetir a captura visual no Paint neste ambiente, sem browser automatizável.

## 2026-11-12 — Preservar eixos na composição gráfica

- **Causa:** os eixos X/Y são portais HTML posicionados no container do gráfico, fora do SVG do visx. A limpeza de todos os filhos do host removia esses rótulos e indicadores junto com o espaço excedente.
- **Correção:** agora cada SVG rasterizado substitui somente seu correspondente no mesmo ponto da cópia. Os wrappers responsivos e os overlays HTML dos eixos permanecem na composição, enquanto o DOM original não é alterado.
- **Validações:** ESLint, TypeScript e `git diff --check` passaram. A revisão visual no Paint ainda requer navegador interativo.

## 2026-11-12 — Manter estrutura SVG e rótulos dos eixos

- **Causa da falha reportada:** o SVG do plot rasterizado contém linhas, marcadores, áreas e grade, mas os rótulos X/Y do visx são portais HTML irmãos do SVG. A captura isolada explicava o gráfico com curvas sem os textos dos eixos.
- **Correção:** a composição temporária mantém a árvore SVG clonada com `viewBox` e definições, preserva os portais HTML do card e posiciona sobre ela uma rasterização do SVG original, usando suas dimensões e coordenadas medidas. O clone é alterado somente para exportação; o card visível permanece igual.
- **Validações:** ESLint, TypeScript e `git diff --check` passaram. Não há navegador automatizável disponível neste ambiente, então colar no Paint não pôde ser validado aqui.

## 2026-11-12 — Manter o centro do gráfico de rosca acima do SVG

- **Causa:** a imagem rasterizada do SVG era anexada no nível do card, acima de todas as camadas. No `PieChart`, o valor central é HTML em uma camada posterior ao SVG; a imagem cobria parcialmente o valor e seu rótulo.
- **Correção:** a rasterização agora fica junto ao SVG no seu contexto de layout: mesma célula CSS Grid nos gráficos de rosca e posição absoluta relativa ao container do plot nos gráficos responsivos. O SVG clonado permanece na árvore com `viewBox` e definições, e a camada HTML central volta a ser pintada sobre a imagem, preservando a ordem visual original.
- **Validações:** ESLint, `tsc --noEmit` e `git diff --check` passaram. O Paint não está disponível para validar a colagem neste ambiente.

## 2026-11-16 — Restaurar marca nos PNGs exportados

- **Correção:** o rodapé exportado voltou a identificar a fonte como “MonitoraME” com a data da captura e agora inclui o logotipo oficial claro, apropriado ao fundo escuro dos cards. A marca é inserida somente no clone temporário, em ambos os modos; não altera o painel na página.
- **Validações:** ESLint, `tsc --noEmit` e `git diff --check` passaram.

## 2026-11-12 — Localizar o SVG do plot sem contar ícones

- **Falha observada:** a exportação retornava “A composição não preservou a estrutura SVG do gráfico”.
- **Causa:** a validação comparava a quantidade de todos os SVGs no card. A cópia remove intencionalmente controles `data-export-ignore`, incluindo seus SVGs Lucide, enquanto o SVG do gráfico permanece; portanto, as contagens totais diferiam.
- **Correção:** a captura encontra especificamente o SVG do plot dentro do grupo do gráfico, identificando-o pelo grupo SVG transformado usado pelo visx. A rasterização substitui somente esse SVG correspondente; ícones excluídos não participam da comparação.
- **Validações:** ESLint, TypeScript e `git diff --check` passaram. A captura visual requer o teste manual no navegador.

## 2026-11-17 - Integrar exportacao de graficos com develop

### Contexto e problema

Ao integrar esta branch em `develop`, havia conflitos em `ChartPanel` e no componente de exportacao, alem da remocao em `develop` do arquivo cumulativo que esta branch ja atualizava. `develop` tambem adicionou opcoes de rotulo, legenda e notificacao da troca entre grafico e tabela.

### Solucao e decisoes tecnicas

A captura PNG desta branch foi mantida e o painel recebeu as opcoes adicionadas em `develop`: callback de troca de visualizacao, rotulo da primeira coluna, nomes das colunas de valores e controle da legenda na tabela. A imagem continua capturando o card na visualizacao ativa; a lista e o centro do grafico de rosca ja fazem parte do DOM renderizado. O lockfile e a versao do Next.js foram mantidos conforme a combinacao automatica do merge.

### Arquivos afetados

- `package.json` e `package-lock.json` - preservam a dependencia de captura e a versao atualizada de Next.js.
- `shared/components/chart-panel.tsx` - integra exportacao, rotulos de tabela, legenda e callback de visualizacao.
- `shared/components/copy-chart-button.tsx` - preserva a captura PNG do card e as exportacoes de dados.
- Este arquivo - preserva o historico cumulativo da branch com o nome atual da branch.

### Comportamento esperado

Os paineis analiticos mantem a exportacao PNG do grafico ou tabela atualmente visivel. A tabela respeita os rotulos especificos do painel, pode ocultar a legenda e informa a pagina quando a visualizacao muda.

### Validacoes executadas

O conflito foi reproduzido localmente contra `origin/develop` e resolvido nos arquivos listados. Nao foram executados lint, TypeScript, testes ou build nesta etapa.

### Limitacoes e como demonstrar

A captura visual e a integridade final do merge ainda precisam de verificacao no navegador. Abra `/analitico`, copie um PNG no modo grafico e no modo tabela; confira tambem a tabela de elementos de despesa e a troca de visualizacao do painel de evolucao.