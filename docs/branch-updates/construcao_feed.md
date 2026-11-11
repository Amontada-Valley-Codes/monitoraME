# Atualizações da branch `construcao_feed`

## 10 de novembro de 2026 — Calendário e agenda da carteira de oportunidades

### Contexto e problema

As telas de calendário e agenda não consultavam o contrato de eventos da carteira. O calendário montava datas diretamente da lista local de editais, sem etapas, responsáveis ou prazos internos da carteira, e a agenda semanal mostrava somente tarefas criadas manualmente.

### Solução e decisões técnicas

Foi criado o DTO e o adaptador demonstrativo para `GET /companies/me/opportunities/calendar`, exposto localmente como `/api/opportunities/calendar`. A resposta é derivada somente dos cartões salvos do board de demonstração. A rota valida timestamps ISO-8601 com fuso e rejeita intervalos maiores que 90 dias; aceita visualização, status e filtros por tipo, edital salvo, etapa, responsável, não atribuído e prioridade.

O calendário agora consulta o intervalo visível do FullCalendar, apresenta modos mês/semana/dia, explicita o intervalo e fuso local, diferencia prazo oficial, prazo interno e publicação e mostra contagens de atenção. A agenda semanal consulta os próprios sete dias e incorpora os prazos da carteira, preservando as tarefas pessoais existentes. Eventos da agenda apontam para o edital correspondente dentro da área de oportunidades. Alterações do board e mutações da carteira invalidam as consultas de calendário.

### Arquivos afetados

- `features/opportunities/calendar-types.ts`: DTOs de consulta, evento e resumo.
- `features/opportunities/calendar-repository.ts`: adaptador tipado de dados demonstrativos e validação do intervalo.
- `features/opportunities/calendar-repository.test.ts`: testes de escopo salvo, filtros, tipos e limite temporal.
- `app/api/opportunities/calendar/route.ts`: rota GET local com validação dos parâmetros e resposta sem cache.
- `features/opportunities/use-opportunity-calendar.ts`: consulta React Query com chave que preserva intervalo e filtros.
- `features/opportunities/board-repository.ts`: inclui o prazo interno no snapshot demonstrativo do cartão.
- `features/opportunities/saved-opportunities-workspace.tsx`: modos e filtros do calendário, resumo, consulta de eventos e integração da agenda semanal.
- `features/opportunities/components/calendar-day-sidebar.tsx`: rótulos e sinais de atenção por tipo de evento.
- `features/opportunities/use-portfolio.ts`: invalidação de board, lista, calendário e histórico após mudanças na carteira.
- `app/globals.css`: distinção visual dos tipos de evento no calendário.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

O calendário e a agenda mostram somente eventos associados às oportunidades salvas no board. Os filtros alteram a consulta, os eventos oficiais e internos usam rótulos e cores diferentes, situações vencidas/bloqueadas/sem responsável/paradas ficam visíveis, e selecionar um evento abre o contexto do edital salvo. A agenda continua permitindo gerenciar tarefas pessoais.

### Validações executadas

- `npm.cmd test` — 40 arquivos e 278 testes passaram.
- `node_modules\\.bin\\tsc.cmd --noEmit` — concluído sem erros.
- ESLint nos oito arquivos de implementação — concluído sem erros.
- `npm.cmd run build` — compilação de produção concluída com sucesso; `/api/opportunities/calendar` aparece como rota dinâmica.
- `git diff --check` — concluído sem erros. Git emitiu somente aviso de conversão LF/CRLF em `features/opportunities/components/opportunity-card.tsx`, arquivo preexistente fora desta mudança.

### Limitações

- O endpoint local é uma fixture demonstrativa, pois a API de produção ainda não está conectada. A invalidação após alterações está preparada, mas a persistência e os valores finais dependem do backend real.
- Não foi feita validação visual interativa no navegador; o build e os testes automatizados passaram.

### Como demonstrar

Abra **Editais salvos ? Calendário**, alterne entre mês, semana e dia, ajuste os filtros e navegue entre datas. Confira o resumo, o intervalo com fuso local e as legendas de prazo oficial/interno. Abra um evento para consultar seu edital salvo. Em **Agenda**, navegue pelas semanas e verifique os eventos da carteira junto das tarefas pessoais.

## 10 de novembro de 2026 — Separação visual dos editais no feed

### Contexto e problema

No feed de oportunidades, os editais eram apresentados como linhas de uma única superfície e separados por divisórias horizontais. Isso deixava pouco evidente onde um edital terminava e o próximo começava.

### Solução e decisões técnicas

Removemos as divisórias do container principal e organizamos os resultados com espaçamento entre itens. Cada edital agora tem fundo `background`, cantos arredondados e sombra discreta, destacando sua superfície contra o fundo suave do feed. A alteração é apenas visual; conteúdo, filtros e navegação permanecem controlados pelo comportamento já existente.

### Arquivos afetados

- `features/opportunities/app.tsx`: container dos resultados sem `divide-y`, com espaçamento entre editais e fundo suave.
- `features/opportunities/components/opportunity-card.tsx`: superfície individual do edital com fundo da página e sombra discreta.
- `docs/branch-updates/construcao_feed.md`: este registro.

### Comportamento esperado

Na listagem de oportunidades, cada edital deve aparecer como um bloco individual sobre o fundo do feed, sem linha divisória entre itens.

### Validações executadas

- Inspeção dos componentes e estilos do feed realizada antes da edição.

### Limitações

- Não foi executada validação automatizada nesta alteração visual.

### Como demonstrar

Abra a tela de oportunidades com resultados disponíveis e compare o espaço entre os editais: cada item deve ter fundo próprio, e nenhuma divisória horizontal deve aparecer entre eles.

## 10 de novembro de 2026 — Carteira de oportunidades em Kanban com contrato JSON demonstrativo

### Contexto e problema

A tela de oportunidades salvas oferecia um Kanban local com três colunas fixas e dados do navegador. O contrato da carteira prevê etapas internas configuradas por empresa, cartões que representam somente oportunidades salvas, paginação por cursor e operações de mudança de etapa e bloqueio. A API ainda não está disponível para esta integração.

### Solução e decisões técnicas

Foi criado um contrato tipado para board, etapas, cartões salvos, atenção e requests de mutation. O Kanban agora consome rotas same-origin `/api/opportunities/...` por meio do cliente HTTP existente, que preserva a sessão em cookies `httpOnly` e não expõe tokens ao JavaScript. As rotas atuais entregam JSON de demonstração e aceitam filtros/paginação; a fonte de board do cliente é isolada para substituição pelo backend.

O quadro renderiza todas as etapas ativas, mantém colunas vazias e só inclui cartões com `status: ACTIVE` provenientes da carteira demonstrativa. Cada cartão separa etapa interna, status oficial e compatibilidade; apresenta prazo, responsável, prioridade, instrução, bloqueio e alertas de atenção. Busca, filtro de responsável/prioridade, carregamento incremental por etapa, drag and drop e controles de mudança de etapa respeitam o status oficial. Mutações enviam `Idempotency-Key`; conflitos `409` recarregam o quadro. Alterações invalidam as chaves previstas para board, lista, calendário e histórico.

A fixture é marcada na interface como demonstrativa e persiste mudanças apenas em `localStorage` com a chave `monitorame:demo-opportunities-board`. Nenhuma conexão real aos endpoints Backend foi ativada. A autorização das operações continuará sendo decisão do Backend.

### Arquivos afetados

- `features/opportunities/board-types.ts`: DTOs TypeScript do contrato Kanban.
- `features/opportunities/board-repository.ts`: fixture JSON e adaptação isolada dos itens da carteira de demonstração.
- `app/api/opportunities/board/route.ts`: leitura demonstrativa com filtros e cursor.
- `app/api/opportunities/saved/[savedOpportunityId]/stage/route.ts`: mutation demonstrativa de etapa e resposta de conflito.
- `app/api/opportunities/saved/[savedOpportunityId]/block/route.ts`: mutation demonstrativa de bloqueio.
- `components/shadcn-studio/kanban/kanban-04.tsx`: interface do quadro e consumo do contrato interno.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

A aba Kanban da carteira exibe somente cartões salvos, nas etapas internas ativas. Alterar etapa ou bloqueio atualiza o cartão imediatamente após a resposta demonstrativa; filtros, alertas de atenção e carregamento por coluna permanecem disponíveis.

### Validações executadas

- `node_modules/.bin/tsc.cmd --noEmit` — concluído sem erros.
- ESLint nos seis arquivos de código alterados — concluído sem erros.

### Limitações

- As rotas são fixtures internas, não chamadas ao Backend; alterações de demonstração ficam no `localStorage` do navegador e não representam estado autoritativo.
- O formato real do payload de board e seus cursores por etapa deve ser confirmado com o OpenAPI vigente do backend antes da troca do adaptador.
- Filtros de demonstração cobrem busca local, responsável e prioridade; os filtros aceitos no contrato real devem ser confirmados com o Backend.
- A invalidação de lista, calendário e histórico está preparada por query keys; essas telas ainda podem usar seus repositórios locais atuais.
- Não foi executado teste automatizado nem build.

### Como demonstrar

Abra `/oportunidades/salvos?visualizacao=kanban`. Confira que há colunas vazias, apenas cartões da carteira, diferenças entre status oficial e etapa interna, e badges de prazo/responsável/bloqueio. Arraste um cartão ou use “Mover”; bloqueie e desbloqueie com motivo; atualize a página e confirme que a fixture preservou o estado no navegador.

## 10 de novembro de 2026 — Modo Lista da carteira com agrupamento e paginação

### Contexto e problema

A alternância Lista/Kanban já existia, mas a visão em lista reutilizava dados do board, sem seguir o contrato próprio de listagem tabular, sem seleção de colunas nem agrupamento real por etapa.

### Solução e decisões técnicas

Adicionamos DTOs tipados para query, item, grupos e resposta do endpoint de lista. O modo Lista consulta `/api/opportunities/list` pelo cliente HTTP same-origin, enviando filtros, ordenação, colunas, agrupamento e cursor serializados. A fixture valida o cursor contra a assinatura dos filtros, ordenação, agrupamento e colunas e rejeita cursores incompatíveis. A lista oferece seleção das 13 colunas permitidas, ordenação, agrupamento por etapa interna, busca, filtros de responsável/prioridade, paginação incremental e resumo de prazos vencidos, responsáveis ausentes, bloqueios e itens parados.

A rota serve JSON demonstrativo derivado somente dos itens ativos da carteira; matching não adiciona itens. O estado de erro permite tentar novamente ou limpar filtros; loading e vazio têm apresentações próprias. Os filtros permanecem na interface durante carregamento e erro.

### Arquivos afetados

- `features/opportunities/board-types.ts`: DTOs e tipos de coluna/ordenação da lista.
- `features/opportunities/list-repository.ts`: projeção e paginação JSON da fixture.
- `features/opportunities/list-repository.test.ts`: testes para inclusão, agrupamento, paginação, cursor e colunas.
- `app/api/opportunities/list/route.ts`: rota demonstrativa com validação do contrato.
- `components/shadcn-studio/kanban/kanban-04.tsx`: tabela, agrupamento, filtros, ordenação e paginação.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

A aba Lista mostra somente oportunidades salvas, mantém etapa interna separada do status PNCP, permite alternar colunas e agrupamento e carrega páginas seguintes sem duplicar itens. Os indicadores mostram atenção sem remover cartões comuns.

### Validações executadas

- `vitest run features/opportunities/list-repository.test.ts` — 4 testes passaram. Uma primeira execução detectou que o cenário de cursor final retornava `null`; o caso foi corrigido para usar filtros que deixam página seguinte disponível.
- `tsc --noEmit` — concluído sem erros.
- ESLint nos arquivos da funcionalidade — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- A rota continua demonstrativa e não chama o Backend; o formato de agrupamento/cursor deve ser confirmado com OpenAPI antes de substituir o adaptador.
- Ordenação de publicação usa `publishedAt` como aproximação de `createdAt` na fixture.
- A paginação do contrato agrupa apenas itens da página atual dentro dos grupos, enquanto `total` do grupo reflete o conjunto filtrado completo.
- Não foi executado build.

### Como demonstrar

Abra `/oportunidades/salvos?visualizacao=lista`. Troque colunas, ordene por prazo ou etapa, agrupe por etapa, pesquise título/órgão e carregue mais. Confira os indicadores de atenção e que os rótulos “Etapa interna” e “Status PNCP” aparecem em colunas distintas.

## 10 de novembro de 2026 — Busca compacta com microfone integrado

### Contexto e problema

Na busca do feed, o input estava limitado a metade da largura de seu wrapper, enquanto o botão de voz era posicionado por um container independente. Isso deixava a relação entre campo e microfone instável quando a largura diminuía e o alvo de hover do microfone ficava estreito.

### Solução e decisões técnicas

O grupo de controles foi alinhado à direita em telas maiores, mantendo o filtro ao lado de um campo de busca compacto (até 25rem ou 38vw). O input ocupa a largura do próprio campo; busca, limpeza e microfone ficam ancorados dentro dele, com padding reservado para os controles. A área do mic foi ampliada para 40px e recebeu hover mais largo.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx`: alinhamento, largura responsiva e controles internos do input.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

O campo permanece compacto e à direita em desktop; em telas menores se adapta ao espaço disponível. O microfone acompanha a largura do input e seu fundo de hover cobre um alvo maior.

### Validações executadas

- `vitest run features/opportunities/use-speech-transcription.test.ts features/opportunities/voice-command-suggestions.test.ts` — 4 testes passaram.
- `tsc --noEmit` — concluído sem erros.
- ESLint no componente de busca — concluído sem erros ou warnings.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executado build nem validação visual em navegador.

### Como demonstrar

Abra a listagem de oportunidades em desktop e reduza a largura da janela. Verifique que o campo fica à direita, permanece compacto, e o microfone continua dentro dele com área de hover ampliada.

## 10 de novembro de 2026 — Controles de busca alinhados em uma linha

### Contexto e problema

O seletor de cenário ficava em uma barra separada abaixo da busca. Isso afastava o controle de demonstração dos filtros usados para explorar oportunidades.

### Solução e decisões técnicas

Movemos o seletor de cenário para a faixa da busca, junto ao menu “Mais filtros” e ao campo de pesquisa. Em telas maiores, os controles permanecem agrupados à direita; a faixa usa `flex-nowrap` para mantê-los alinhados em uma linha. O título e a descrição do feed seguem na barra abaixo, sem o seletor duplicado.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx`: recebe o cenário e renderiza o seletor na faixa dos controles.
- `features/opportunities/app.tsx`: transfere estado do cenário para a busca e remove o seletor da barra inferior.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

Busca, cenário e “Mais filtros” ficam na mesma faixa de controles. A mudança de cenário continua redefinindo a página atual.

### Validações executadas

- Testes de transcrição por voz e sugestões — 4 testes passaram.
- TypeScript (`tsc --noEmit`) — concluído sem erros.
- ESLint nos componentes afetados — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executada validação visual em navegador; em viewports estreitos a faixa pode comprimir o campo de busca para manter os controles na mesma linha.

### Como demonstrar

Abra a tela de oportunidades e confira a faixa superior: seletor de cenário, “Mais filtros” e pesquisa devem aparecer lado a lado.

## 10 de novembro de 2026 — Painel de busca rápida mais largo

### Contexto e problema

O acionador da busca rápida ocupa a largura da sidebar, mas o diálogo aberto usava a largura padrão estreita. Isso limitava o espaço para ler sugestões e digitar consultas.

### Solução e decisões técnicas

Aumentamos o painel da busca rápida para até 42rem (com limite relativo à viewport) e `sm:max-w-xl`. Em telas menores, a largura continua limitada pela viewport. O modo de busca por voz mantém seu tamanho e posicionamento próprios.

### Arquivos afetados

- `features/opportunities/components/opportunity-sidebar.tsx`: largura responsiva do diálogo de busca rápida.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

Ao acionar “Busca rápida” na sidebar, o painel abre mais largo em desktop e cabe na tela em dispositivos estreitos.

### Validações executadas

- Testes de busca por voz e sugestões — 4 testes passaram.
- TypeScript (`tsc --noEmit`) — concluído sem erros.
- ESLint no componente da sidebar — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executada validação visual em navegador.

### Como demonstrar

Acione “Busca rápida” na sidebar em desktop e em janela estreita; compare a largura do painel e confirme que ele não ultrapassa a viewport.

## 10 de novembro de 2026 — Faixa de busca sem quebra com mensagens do microfone isoladas

### Contexto e problema

A faixa do seletor de cenário, filtros e pesquisa podia quebrar quando o espaço horizontal diminuía ou quando o microfone mostrava mensagens de estado. A mensagem vermelha ocupava o fluxo do layout e podia alterar a disposição dos controles.

### Solução e decisões técnicas

A faixa agora mantém `flex-nowrap`; em viewports estreitas, os controles permanecem na mesma linha com rolagem horizontal no próprio container. Seletor e campo têm largura mínima e não encolhem. Erros e estado de escuta são posicionados abaixo do campo, sobre o conteúdo, fora do fluxo flex, evitando que alterem largura ou quebra dos controles.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx`: faixa sem quebra, rolagem horizontal responsiva e mensagens sobrepostas abaixo do campo.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

Cenário, “Mais filtros” e pesquisa permanecem na mesma linha, mesmo quando há mensagem de erro ou escuta ativa. Em telas estreitas, o usuário pode rolar horizontalmente para acessar controles.

### Validações executadas

- Testes de transcrição por voz e sugestões — 4 testes passaram.
- TypeScript (`tsc --noEmit`) — concluído sem erros.
- ESLint no componente de busca — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executada validação visual em navegador.
- Em viewport menor que a largura combinada dos controles, a faixa requer rolagem horizontal.

### Como demonstrar

Abra o feed numa janela estreita, acione o microfone e verifique que os controles continuam na mesma faixa; a mensagem aparece abaixo do campo e é possível rolar horizontalmente se necessário.

## 10 de novembro de 2026 — Remoção da borda no input da Busca rápida

### Contexto e problema

O campo da Busca rápida mostrava uma borda visual duplicada/instável no grupo do input.

### Solução e decisões técnicas

`CommandInput` recebeu uma classe opcional para o wrapper visual do InputGroup. A Busca rápida usa essa opção para remover borda e ring somente nessa instância, sem afetar outros consumidores do componente compartilhado.

### Arquivos afetados

- `components/ui/command.tsx`: classe opcional para estilizar o wrapper do input de comando.
- `features/opportunities/components/opportunity-sidebar.tsx`: remoção da borda e ring no campo da Busca rápida.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

O campo da Busca rápida não exibe a borda que estava bugada; os controles internos continuam alinhados e clicáveis.

### Validações executadas

- Testes de voz e sugestões — 4 testes passaram.
- TypeScript (`tsc --noEmit`) — concluído sem erros.
- ESLint nos dois componentes — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executada validação visual em navegador.

### Como demonstrar

Abra “Busca rápida” pela sidebar e confira que o campo não apresenta mais a borda problemática.

## 10 de novembro de 2026 — Campo da Busca rápida mais alto e com container espaçado

### Contexto e problema

O campo da Busca rápida estava baixo e muito próximo das bordas do diálogo. A interação de foco também reexibia a borda e o ring que haviam sido removidos no estado normal.

### Solução e decisões técnicas

O wrapper do `CommandInput` passou a aceitar classes próprias para o container externo. Na Busca rápida, o container usa `p-3`, o grupo/input aumenta para 40px de altura e as regras de borda/ring são removidas também no foco. A alteração continua localizada nessa instância.

### Arquivos afetados

- `components/ui/command.tsx`: prop opcional de classe para o container externo do CommandInput.
- `features/opportunities/components/opportunity-sidebar.tsx`: altura, padding e remoção da borda/ring em foco.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

O campo fica ligeiramente mais alto, com espaço ao redor dentro do diálogo, sem borda ou ring ao receber foco.

### Validações executadas

- Testes de voz e sugestões — 4 testes passaram.
- TypeScript (`tsc --noEmit`) — concluído sem erros.
- ESLint nos dois componentes — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executada validação visual em navegador.

### Como demonstrar

Abra “Busca rápida”, foque o input e confira a altura de 40px, o padding em volta e a ausência de borda/ring antes e durante o foco.

## 10 de novembro de 2026 — Espaçamento entre itens da Busca rápida

### Contexto e problema

As opções exibidas dentro do diálogo de Busca rápida ficavam visualmente muito próximas, dificultando a leitura e a seleção.

### Solução e decisões técnicas

A instância do CommandDialog da Busca rápida agora aplica espaçamento vertical entre itens e grupos e um pequeno respiro antes da lista. As classes são aplicadas somente ao diálogo dessa busca.

### Arquivos afetados

- `features/opportunities/components/opportunity-sidebar.tsx`: espaçamento entre resultados e grupos no diálogo.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

Resultados da Busca rápida ficam mais separados, com área clicável mais confortável e distinção visual entre grupos.

### Validações executadas

- Testes de voz e sugestões — 4 testes passaram.
- TypeScript (`tsc --noEmit`) — concluído sem erros.
- ESLint no componente da sidebar — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executada validação visual em navegador.

### Como demonstrar

Abra “Busca rápida” e observe o espaço entre a barra de pesquisa, grupos e itens de resultado.

## 10 de novembro de 2026 — Correção de hydration mismatch no resumo de acesso

### Contexto e problema

A renderização do servidor apresentava o skeleton de carregamento do resumo de acesso. Quando o componente hidratava, a sessão no provider já podia ter sido resolvida para visitante, fazendo o cliente renderizar o bloco de visitante no lugar do skeleton e disparando “Hydration failed”.

### Solução e decisões técnicas

`OpportunityAccessSummary` agora usa `useSyncExternalStore` com snapshot de servidor `false` e snapshot do cliente `true` para detectar o fim da hidratação sem depender de um estado atualizado por efeito. Enquanto o snapshot ainda é o do servidor, o componente mantém o skeleton de acesso. Depois da hidratação, usa o estado real da sessão e a consulta de permissões. Isso conserva SSR e alinha a primeira renderização do cliente ao HTML entregue.

### Arquivos afetados

- `features/opportunities/components/opportunity-access-summary.tsx`: gate de hidratação para manter markup inicial consistente.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

A área de acesso inicia no skeleton tanto no HTML SSR quanto na hidratação do navegador; em seguida mostra visitante, acesso carregado ou erro conforme sessão e consulta.

### Validações executadas

- `vitest run features/opportunities/access.test.ts features/opportunities/access-policy.test.ts` — 13 testes passaram.
- `tsc --noEmit` — concluído sem erros.
- ESLint no resumo de acesso — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executado build nem reproduzida a navegação em navegador.

### Como demonstrar

Carregue `/oportunidades` com e sem sessão e confira o console: o resumo deve mostrar o skeleton durante SSR/hidratação e depois atualizar sem aviso de hydration mismatch.

## 10 de novembro de 2026 — Rolagem de opções e remoção definitiva da borda da Busca rápida

### Contexto e problema

A lista de opções da Busca rápida não apresentava uma área de rolagem consistente quando o painel tinha altura limitada. A borda do input também continuava visível porque era aplicada pelo wrapper `InputGroup`, inclusive no foco, apesar das classes utilitárias anteriores.

### Solução e decisões técnicas

O painel de pesquisa agora tem altura máxima responsiva. A lista usa o espaço vertical disponível, limita sua própria área e rola verticalmente. `CommandInput` recebeu um estilo opcional para o wrapper visual; a Busca rápida define a borda, sombra e outline como removidos por estilo inline, prevalecendo sobre as regras de foco do `InputGroup`. Outros campos de comando permanecem sem alteração.

### Arquivos afetados

- `components/ui/command.tsx`: estilo opcional para wrapper e suporte a lista flexível com altura mínima zero.
- `features/opportunities/components/opportunity-sidebar.tsx`: altura limitada do painel, rolagem dos resultados e remoção inline da borda/sombra do input.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

O painel mantém pesquisa fixa no topo e permite percorrer todas as opções no conteúdo abaixo. A borda não aparece no input em repouso nem durante o foco.

### Validações executadas

- Testes de voz e sugestões — 4 testes passaram.
- TypeScript (`tsc --noEmit`) — concluído sem erros.
- ESLint nos dois componentes — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executada validação visual em navegador.

### Como demonstrar

Abra “Busca rápida”, role a lista até os itens finais e foque o input; confira que a lista rola e a borda permanece ausente.

## 10 de novembro de 2026 — Altura automática do painel com lista rolável

### Contexto e problema

A altura fixa aplicada ao diálogo da Busca rápida para habilitar rolagem fazia o painel parecer maior mesmo quando havia poucos resultados.

### Solução e decisões técnicas

Removemos a altura fixa do diálogo no modo de busca normal para ele voltar a crescer conforme o conteúdo. A lista de opções mantém seu limite próprio de `max-h-72` e `overflow-y-auto`, permitindo percorrer as opções adicionais sem fixar a altura total do painel. O modo de escuta por voz mantém altura limitada própria.

### Arquivos afetados

- `features/opportunities/components/opportunity-sidebar.tsx`: altura do diálogo normal automática e classes de rolagem local na lista.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

O painel volta à altura natural para poucas opções; quando a lista passa do limite, somente a região de opções rola.

### Validações executadas

- Testes de voz e sugestões — 4 testes passaram.
- TypeScript (`tsc --noEmit`) — concluído sem erros.
- ESLint no componente da sidebar — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executada validação visual em navegador.

### Como demonstrar

Abra “Busca rápida” com poucas opções e confira que o painel fica compacto; pesquise um termo com muitas opções e role a lista para acessar as demais.

## 10 de novembro de 2026 — Campo da Busca rápida com InputGroup e modal mantido

### Contexto e problema

A Busca rápida precisava adotar a variante visual de pesquisa com ícone e microfone, mantendo o modal, a filtragem de funcionalidades e a abertura pelo atalho de teclado.

### Solução e decisões técnicas

Criamos `InputSearchIconDemo` em `components/shadcn-studio/input/input-38.tsx`, seguindo a estrutura shadcn já instalada e usando `InputGroup`, `InputGroupInput`, `InputGroupAddon`, `Label` e `Button` existentes. O componente integra o microfone da busca por voz e o botão de fechar. Na sidebar, o campo substitui o input visual anterior; o `CommandInput` original permanece oculto e sincronizado para que o cmdk continue filtrando os itens sem duplicar visualmente o campo. O atalho Ctrl+K/?K e o estado do modal permanecem no shell existente.

### Arquivos afetados

- `components/shadcn-studio/input/input-38.tsx`: variante visual de busca com ícones de pesquisar/voz e ação de fechar.
- `features/opportunities/components/opportunity-sidebar.tsx`: usa a nova variante e sincroniza seu valor com a busca de comandos.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

A busca rápida abre pelo botão da sidebar ou por Ctrl+K/?K. Digitar no novo campo filtra os mesmos destinos; o microfone continua iniciando/parando a transcrição e os resultados continuam selecionáveis.

### Validações executadas

- Testes de voz e sugestões — 4 testes passaram.
- TypeScript (`tsc --noEmit`) — concluído sem erros.
- ESLint nos arquivos afetados — concluído sem erros.
- `git diff --check` — concluído sem erros.

### Limitações

- Não foi executada validação em navegador para confirmar visualmente foco, atalhos e seleção de resultados.

### Como demonstrar

Abra Busca rápida pelo botão da sidebar e por Ctrl+K/?K. Pesquise uma opção, selecione-a e teste o microfone e o botão de fechar.

## 10 de novembro de 2026 — Ícones do campo de busca ligados aos tokens do tema

### Contexto e problema

Os ícones de pesquisa rápida usavam `--icon-secondary`, que acompanha contraste claro/escuro, mas não a cor de destaque escolhida no seletor de tema. Por isso, a personalização de cor não ficava visível nos ícones.

### Solução e decisões técnicas

Os ícones de pesquisa, microfone e fechamento agora leem `--icon-accent` (com fallback para `--primary`), tokens ligados ao acento que o seletor de tema atualiza. Durante a escuta, o microfone usa `--icon-active`. O fundo hover das ações também deriva de `--primary`.

### Arquivos afetados

- `components/shadcn-studio/input/input-38.tsx`: cores explícitas dos três ícones via tokens semânticos.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

Os ícones acompanham a cor de destaque selecionada nos temas claro, escuro e personalizados; o microfone mantém destaque próprio durante a escuta.

### Validações executadas

- `npm.cmd test` — 39 arquivos e 274 testes passaram.
- `node_modules\\.bin\\tsc.cmd --noEmit` — concluído sem erros.
- `node_modules\\.bin\\eslint.cmd components/shadcn-studio/input/input-38.tsx` — concluído sem erros.
- `git diff --check` — concluído sem erros; Git reportou apenas aviso de conversão LF/CRLF em arquivo preexistente fora desta mudança.

### Limitações

- Não foi executada validação visual alternando temas no navegador.

### Como demonstrar

Abra a Busca rápida, alterne a cor de destaque em Temas e confira pesquisa, microfone e fechar; inicie a voz para ver o estado ativo do microfone.

## 10 de novembro de 2026 — Padronização visual das telas de oportunidades

### Contexto e problema

As áreas de busca, matching, carteira, calendário, notificações, detalhes e ajuda usavam combinações locais de bordas, fundos, sombras e espaçamentos. Isso fazia cartões da mesma família parecerem diferentes e tornava ajustes visuais repetitivos.

### Solução e decisões técnicas

Ampliamos os componentes shadcn já existentes com variantes semânticas reutilizáveis para cartões (`default`, `surface`, `interactive` e `inset`) e badges (`brand`, `success`, `warning` e `info`). As telas de oportunidades passaram a usar essas variantes para superfícies e sinalizações, enquanto divisórias de lista, calendários, drawers e áreas de navegação mantêm os tratamentos que comunicam sua função. Removemos fundos cinza duplicados do feed e removemos sobrescritas de fundo em páginas de detalhes. O `globals.css` foi revisado: os tokens semânticos existentes já cobrem bordas, superfícies e estados, então não foi necessário adicionar cores ou estilos globais. Nenhum arquivo novo de componente foi criado.

### Arquivos afetados

- `components/ui/card.tsx`: variantes de superfície reutilizáveis com borda e cores semânticas.
- `components/ui/badge.tsx`: variantes semânticas para marca e estados.
- `features/opportunities/components/opportunity-ui.tsx`: toolbar compartilhada usa o cartão padronizado.
- `features/opportunities/components/opportunity-card.tsx` e `features/opportunities/components/matching-opportunity-card.tsx`: cartões do feed e matching alinhados à superfície padrão.
- `features/opportunities/app.tsx`, `features/opportunities/matching-page.tsx`, `features/opportunities/notifications-page.tsx`, `features/opportunities/notification-detail-page.tsx`, `features/opportunities/portfolio-page.tsx`, `features/opportunities/saved-opportunities-workspace.tsx`, `features/opportunities/components/opportunity-details.tsx`, `features/opportunities/components/opportunity-access-summary.tsx` e `app/oportunidades/ajuda/opportunity-help-center.tsx`: aplicação das variantes e remoção de estilos de superfície duplicados.
- `features/opportunities/components/README.md`: orientação de uso dos cartões compartilhados.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

Superfícies equivalentes nas sessões de oportunidades usam a mesma borda `border-border`, fundo `bg-card` ou `bg-muted` e raio padrão definidos pelos componentes shadcn. Estados de prazo, bloqueio, sucesso e compatibilidade continuam distinguíveis com tokens semânticos. Layouts estruturais e estados de atenção mantêm seus próprios elementos sem criar uma linguagem visual concorrente.

### Validações executadas

Validações concluídas: `npm.cmd test` — 40 arquivos e 278 testes passaram; `node_modules\\.bin\\tsc.cmd --noEmit` — concluído sem erros; `npm.cmd run lint` — concluído sem erros (aviso preexistente de `<img>` e dois avisos em arquivo de perfil); `npm.cmd run build` — compilação de produção concluída; `git diff --check` — concluído sem erros, com aviso de conversão LF/CRLF em `opportunity-card.tsx`.

### Limitações

Não foi feita uma revisão visual interativa no navegador nesta etapa.

### Como demonstrar

Abra busca de oportunidades, resultados de matching, notificações, detalhes de um edital, carteira em lista/kanban/calendário e central de ajuda. Compare as bordas e fundos dos cartões e confira que estados semânticos ainda têm cores distintas.


## 10 de novembro de 2026 — Contraste entre fundo e cartões no tema escuro

### Contexto e problema

No tema escuro, a diferença entre o fundo geral e os cartões de editais era pequena, reduzindo a separação visual das oportunidades.

### Solução e decisões técnicas

Escurecemos o token global de fundo para `oklch(0.10 0 0)` e clareamos os tokens de cartão e popover para `oklch(0.22 0 0)`. O token muted passou para `oklch(0.19 0 0)` para manter tons de apoio entre o fundo e os cartões. Como os componentes usam tokens semânticos, a distinção se aplica ao feed e às demais áreas com cartões sem estilos locais ou novos componentes.

### Arquivos afetados

- `shared/styles/tokens.css`: contraste dos tokens do tema escuro.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

O fundo do tema escuro aparece mais próximo do preto; os cartões de editais e popovers ficam visivelmente mais claros, preservando o contraste do texto e as cores de estado.

### Validações executadas

Validações concluídas: `npm.cmd test` — 40 arquivos e 278 testes passaram; `npm.cmd run lint` — sem erros, com três avisos preexistentes fora desta mudança; `node_modules\\.bin\\tsc.cmd --noEmit` — sem erros via build; `npm.cmd run build` — compilação de produção concluída; `git diff --check` — concluído sem erros, com aviso de conversão LF/CRLF em `opportunity-card.tsx`.

### Limitações

A aparência final depende do monitor e da calibração de brilho. Não foi feita inspeção visual interativa nesta etapa.

### Como demonstrar

Ative o tema escuro e abra o feed de oportunidades. Compare o fundo da página com os cartões dos editais; confira também carteiras, notificações e outros cartões para validar a aplicação consistente dos tokens.


## 10 de novembro de 2026 — Verificação das integrações da carteira e cartões sem hover

### Contexto e problema

A revisão das integrações de Kanban, Lista e Calendário/Agenda encontrou três falhas no caminho demonstrativo: os cursores do Kanban não eram fornecidos por coluna, páginas seguintes substituíam cartões já carregados, e a Lista podia preencher o prazo interno com a data oficial. Além disso, mutations feitas pelo Route Handler não persistiam no armazenamento do navegador que a fixture tentava usar.

### Solução e decisões técnicas

O Kanban agora cria cursores isolados por etapa e vinculados aos filtros, rejeita cursor incompatível e acumula resultados sem duplicar cartões. A fixture mantém mutations no escopo do processo servidor durante a demonstração. A Lista mantém uma única consulta por critério, acumula páginas manualmente, mescla grupos por etapa e só exibe prazo interno quando esse campo existe. Os cartões do feed e de matching usam a superfície padrão sem efeito de hover; o token `--card` do tema escuro os mantém mais claros que o fundo.

A revisão confirmou que calendário e agenda consultam a fixture da carteira salva, limitam a faixa a 90 dias, aplicam os filtros e invalidam as consultas após mutations da carteira. A agenda pessoal continua local ao navegador.

### Arquivos afetados

- `components/shadcn-studio/kanban/kanban-04.tsx`: acumulação de páginas, agrupamento e cursor da lista; cursor por etapa e ausência de hover nos cartões do feed/matching mantida nos componentes correspondentes.
- `app/api/opportunities/board/route.ts` e `features/opportunities/board-repository.ts`: paginação por etapa, validação do cursor e persistência demonstrativa entre chamadas do processo.
- `features/opportunities/list-repository.ts` e `features/opportunities/list-repository.test.ts`: prazo interno tipado corretamente e testes de persistência/cursor.
- `features/opportunities/components/opportunity-card.tsx` e `features/opportunities/components/matching-opportunity-card.tsx`: cartões sem hover.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

Kanban mantém colunas vazias e carrega cada etapa separadamente sem perder os cartões anteriores. Lista preserva filtros/ordenação durante a paginação, mantém grupos únicos e diferencia prazo oficial de prazo interno. Calendário e agenda exibem apenas eventos das oportunidades salvas conforme o intervalo e filtros ativos. Cartões do feed e matching não mudam ao passar o ponteiro e permanecem destacados no tema escuro.

### Validações executadas

Validações concluídas: `npm.cmd test` — 40 arquivos e 281 testes passaram; `node_modules\\.bin\\tsc.cmd --noEmit` — concluído sem erros; ESLint nos arquivos alterados — concluído sem erros; `npm.cmd run build` — compilação de produção concluída; `git diff --check` — concluído sem erros, com aviso de conversão LF/CRLF no arquivo de cartão do feed.

### Limitações

As rotas continuam usando dados demonstrativos, como solicitado antes de a API real estar disponível. A persistência da fixture de carteira é em memória no processo servidor e serve somente à demonstração; produção deve apontar para o serviço do backend. Não foi feita inspeção visual interativa no navegador.

### Como demonstrar

Abra **Editais salvos ? Kanban** e carregue mais cartões em uma etapa (a fixture atual não excede o limite padrão, então a paginação pode ser conferida nos testes com limite reduzido). Alterne para **Lista**, agrupe por etapa, altere colunas e ordene/pagine. Abra **Calendário** e **Agenda** para conferir os prazos e filtros. No tema escuro, mova o ponteiro sobre os cartões do feed e matching e confirme que não há mudança de estilo.


## 11 de novembro de 2026 — Correção de sintaxe nas telas de oportunidades

### Contexto e problema

A execução de `npm run lint` no CI falhava com erros de parsing em `opportunity-details.tsx` e `matching-page.tsx`. Os arquivos estavam truncados no meio de um componente: detalhes continha uma segunda implementação incompleta e a tela de compatibilidade tinha funções declaradas dentro do JSX aberto, além de referências a estado e serviços ausentes.

### Solução e decisões técnicas

Restauramos a tela de compatibilidade usando a consulta paginada de matches, os filtros existentes, o gate de acesso, os cartões já existentes e a submissão de perfil disponível. O detalhe converte o DTO de compatibilidade pelo adaptador existente para preservar o layout e usa o botão de carteira com validação de permissão. A leitura exige `MATCHING_READ` e a ação de atualização só aparece quando o acesso inclui `MATCHING_SUBMIT`. Removemos trechos duplicados/incompletos e aproveitamos `formatDeadline` no cartão de compatibilidade.

### Arquivos afetados

- `features/opportunities/matching-page.tsx`: estrutura JSX e fluxo de consulta, filtragem, estados de erro/vazio, acesso e paginação.
- `features/opportunities/components/opportunity-details.tsx`: fechamento do componente interrompido e uso do DTO e botão de carteira existentes.
- `features/opportunities/components/opportunity-access-gate.tsx`: suporte a permissão específica por área sem alterar a permissão padrão por rota.
- `features/opportunities/components/matching-opportunity-card.tsx`: uso do formatador de prazo que já existia.
- `docs/branch-updates/construcao_feed.md`: este registro cumulativo.

### Comportamento esperado

O ESLint consegue analisar as duas telas sem erros de sintaxe. A tela de compatibilidade consulta o serviço existente, mostra filtros e navegação por cursor, apresenta erro/vazio/carregamento e permite enviar o perfil para atualização. A tela de detalhe apresenta os dados do DTO e encaminha o salvamento pela operação autorizada do backend.

### Validações executadas

- `npm.cmd run lint` — concluído, zero erros; restam cinco avisos em `document-viewer-dialog.tsx`, `portfolio-page.tsx` e `profile-section-navigation.tsx`.
- A execução de lint não valida build, contratos ao vivo ou aparência no navegador.

### Limitações

A API de compatibilidade e de salvamento não foi chamada durante esta correção; a demonstração depende de sessão, assinatura e permissões válidas no backend.

### Como demonstrar

Execute `npm run lint`. Em uma sessão autorizada, abra a área Editais compatíveis, pesquise e refine resultados, percorra páginas de cursor, solicite atualização do matching e abra um edital para consultar detalhes e salvar na carteira.


### Complemento de validação — TypeScript

Após adaptar os itens do DTO de matching com `toOpportunity` antes de passá-los ao cartão, `npx tsc --noEmit` concluiu sem erros. A conversão usa o adaptador existente, preservando os campos exigidos pelo modelo de apresentação.
