# Atualizações da branch CU-1dfwuhm7637_Integrar-CalendarioAgenda-de-oportunidades

## 17/11/2026 — Calendário e agenda ligados à carteira real

**Contexto:** As telas `/oportunidades/salvos?visualizacao=calendar` e `/oportunidades/salvos?visualizacao=agenda` já existiam, mas a rota local de calendário respondia com dados de demonstração gerados a partir de fixtures. O Backend documenta `GET /companies/me/opportunities/calendar` para eventos da carteira autenticada.

**Problema:** A interface apresentava eventos fictícios, e o painel lateral tentava associá-los a dados demonstrativos. O resumo também identificava o conteúdo como demonstração, embora o objetivo do fluxo fosse acompanhar a carteira da empresa.

**Solução:** A rota BFF `/api/opportunities/calendar` agora encaminha o intervalo e os filtros para o endpoint real por meio do proxy autenticado existente, que usa `BACKEND_API_URL`, cookies httpOnly, renovação de sessão e cabeçalhos `private, no-store`. O calendário e a agenda projetam os eventos retornados pelo Backend. Os links de mês, painel do dia e agenda usam a rota `/oportunidades/edital/{identificador}/{ano}`, separando cada segmento PNCP e evitando codificar a barra do identificador dentro de um único segmento. Campos não fornecidos pelo contrato deixaram de ser preenchidos por fixtures. Eventos com timestamp inválido são ignorados. Datas `allDay` usam a data civil UTC da resposta como data local do calendário, evitando deslocamento para o dia anterior em fusos negativos.

**Decisões técnicas:** A consulta mantém os limites calculados pelo FullCalendar ou pela semana da agenda, em ISO-8601 com fuso, e encaminha os filtros existentes sem montar um contrato paralelo. A carteira continua determinada pela sessão validada no Backend; nenhum identificador de empresa é enviado pelo frontend. O contrato atual produz prazos oficiais e internos. Tarefas pessoais já criadas pelo usuário na agenda continuam armazenadas localmente e separadas dos eventos da carteira.

**Arquivos afetados:** `app/api/opportunities/calendar/route.ts`, `features/opportunities/saved-opportunities-workspace.tsx`, `features/opportunities/components/calendar-day-sidebar.tsx`, `features/opportunities/calendar-date.ts`, `features/opportunities/calendar-date.test.ts`, `features/opportunities/opportunity-links.ts` e `features/opportunities/opportunity-links.test.ts`; removidos `features/opportunities/calendar-repository.ts` e `features/opportunities/calendar-repository.test.ts`, que implementavam apenas o calendário demonstrativo.

**Comportamento esperado e demonstração:** Com uma sessão vinculada a uma empresa e oportunidades salvas, acesse `/oportunidades/salvos?visualizacao=calendar` para consultar os prazos por mês, semana ou dia. Selecione um dia e clique em um evento para abrir o edital. Acesse `/oportunidades/salvos?visualizacao=agenda` para consultar os prazos por semana, avançar ou retroceder e abrir um edital. Períodos vazios mostram mensagem própria; erros do Backend oferecem nova tentativa.

**Validações executadas:** `npm.cmd test -- features/opportunities/calendar-date.test.ts features/opportunities/opportunity-links.test.ts` passou com 5 testes; cobrem timestamps válidos/inválidos, preservação da data all-day e montagem da rota de detalhes com segmentos PNCP separados. ESLint direcionado aos arquivos alterados passou. `npm.cmd run build` passou, incluindo checagem TypeScript e geração de 77 páginas/rotas. `git diff --check` passou. A configuração `BACKEND_API_URL` foi confirmada no `.env` sem expor seu valor.

**Limitações:** A consulta ao Backend real ainda depende de uma sessão autenticada com empresa vinculada e do serviço acessível no ambiente configurado. Não foi possível validar o fluxo visual ponta a ponta sem uma conta autenticada; a configuração `BACKEND_API_URL` está presente no `.env` e seu valor não foi exposto.

## 17/11/2026 — Rolagem vertical do calendário mensal

**Contexto:** A visualização mensal fixa seis semanas e distribui os dias em linhas com altura mínima para manter a leitura dos eventos.

**Problema:** A área da grade e os roladores do FullCalendar estavam configurados com `overflow: hidden`, enquanto a grade tentava ocupar 100% da altura disponível. Em telas menores, a última semana ficava cortada sem possibilidade de rolagem.

**Solução:** O FullCalendar usa altura automática, preserva a altura mínima das linhas e rola verticalmente dentro do próprio painel do calendário. A rolagem fica limitada à grade, mantém os controles e filtros visíveis e apresenta uma barra discreta.

**Arquivos afetados:** `app/globals.css` e `features/opportunities/saved-opportunities-workspace.tsx`.

**Comportamento esperado e demonstração:** Abra `/oportunidades/salvos?visualizacao=calendar` em um viewport no qual o mês não caiba inteiro. Role dentro da grade para acessar os dias finais; os controles, filtros e resumo permanecem no topo.

**Validações executadas:** ESLint direcionado ao componente passou. `npm.cmd run build` passou, incluindo TypeScript e geração das 77 páginas/rotas. `git diff --check` passou.

**Limitações:** A rolagem ainda precisa de validação visual no navegador em uma tela com altura reduzida.

## 17/11/2026 — Desalvar editais pelo calendário

**Contexto:** O calendário e o painel diário já exibiam oportunidades salvas e permitiam abrir seus detalhes, mas não ofereciam a ação de remover um edital da carteira nessa tela.

**Problema:** Para retirar um edital, a pessoa precisava sair do calendário e acessar outra visualização da carteira.

**Solução:** O painel lateral do dia agora exibe a ação **Desalvar** apenas quando o perfil possui `OPPORTUNITIES_ARCHIVE`. A ação solicita confirmação, chama `removeMatch` (o mesmo DELETE usado pelo Kanban), informa sucesso ou erro e invalida as consultas de salvos, quadro, lista, calendário e histórico. O Backend continua decidindo a autorização e preserva o histórico do edital arquivado.

**Arquivos afetados:** `features/opportunities/saved-opportunities-workspace.tsx` e `features/opportunities/components/calendar-day-sidebar.tsx`.

**Comportamento esperado e demonstração:** Em `/oportunidades/salvos?visualizacao=calendar`, selecione um dia com evento. Use **Desalvar** ao lado do evento e confirme. O evento deve desaparecer após a atualização, e a carteira deve refletir a remoção. Cancele a confirmação para manter o edital salvo.

**Validações executadas:** Os testes de datas e links passaram (5 testes). ESLint direcionado aos dois componentes alterados passou. `npm.cmd run build` passou, incluindo checagem TypeScript e geração de 77 páginas/rotas. `git diff --check` passou.

**Limitações:** Não há uma sessão real de empresa disponível nesta execução para verificar a permissão e a persistência ponta a ponta.

## 18/11/2026 — Contagem diária de editais no calendário

**Contexto:** A grade mensal mostrava cartões individuais dos eventos, que podiam ocupar o espaço dos dias e não resumiam quantos editais diferentes tinham prazo naquela data.

**Problema:** A leitura mensal ficava densa e podia contar visualmente eventos de um mesmo edital como entradas separadas.

**Solução:** Removidos os cartões individuais da grade mensal. Cada dia com eventos agora mostra um indicador acessível com o número de editais salvos distintos naquele dia. Clicar no indicador seleciona a data e abre o painel diário com todos os eventos e ações existentes, inclusive desalvar quando autorizado.

**Arquivos afetados:** `features/opportunities/saved-opportunities-workspace.tsx`, `features/opportunities/calendar-date.ts`, `features/opportunities/calendar-date.test.ts` e `app/globals.css`.

**Comportamento esperado e demonstração:** Em `/oportunidades/salvos?visualizacao=calendar`, observe os dias com o indicador “1 edital” ou “N editais”. Clique no indicador; o painel lateral deve mostrar os eventos do dia e permitir abrir ou desalvar os editais.

**Validações executadas:** Os testes de datas, contagem diária e links passaram (6 testes). ESLint direcionado passou. `npm.cmd run build` passou, incluindo checagem TypeScript e geração de 77 páginas/rotas. `git diff --check` passou.

**Limitações:** A exibição visual precisa ser conferida no navegador com dados reais da carteira.

## 18/11/2026 — Cores de urgência dos prazos

**Contexto:** O calendário passou a resumir por dia a quantidade de editais distintos e abrir seus eventos em um painel.

**Problema:** Os indicadores tinham a mesma cor, então a pessoa precisava abrir cada dia para saber se o prazo estava vencido ou próximo.

**Solução:** Indicadores diários e cartões do painel usam vermelho para eventos marcados pelo Backend como atrasados, laranja para prazos oficiais/internos que vencem nos próximos sete dias e verde para prazos que vencem depois desse intervalo. A cor diária representa o estado mais urgente entre os eventos daquele dia; a legenda explica cada cor. Publicações e eventos sem prazo recebem estilo neutro.

**Arquivos afetados:** `features/opportunities/calendar-date.ts`, `features/opportunities/calendar-date.test.ts`, `features/opportunities/saved-opportunities-workspace.tsx` e `features/opportunities/components/calendar-day-sidebar.tsx`.

**Comportamento esperado e demonstração:** Acesse o calendário da carteira. Dias com prazo atrasado aparecem em vermelho; prazos nos próximos sete dias, em laranja; prazos posteriores, em verde. Clique em um dia para ver os mesmos estados e os rótulos textuais nos eventos.

**Validações executadas:** Testes de classificação e agregação diária passaram (5 testes). ESLint direcionado passou. `npm.cmd run build` passou, incluindo TypeScript e geração de 77 páginas/rotas. `git diff --check` passou.

**Limitações:** A regra de atraso respeita o sinal autoritativo `overdue` do Backend. A janela de sete dias para “encerrando” acompanha o resumo `upcoming` descrito no contrato.
