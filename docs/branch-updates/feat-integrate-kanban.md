# Atualizações da branch feat-integrate-kanban

## 17/11/2026 — Integração do Kanban de editais salvos

**Contexto:** A página `/oportunidades/salvos?visualizacao=kanban` já possuía um quadro demonstrativo. O Backend disponibiliza `GET /companies/me/opportunities/board` e `PATCH /companies/me/opportunities/saved/{savedOpportunityId}/stage` para a carteira vinculada à sessão.

**Problema:** O quadro e a movimentação usavam uma fixture local. Cartões e etapas não refletiam a empresa autenticada, e mover um edital não persistia na carteira real.

**Solução:** A visualização existente agora lê colunas, cartões, total e cursores do Backend. A movimentação por arrastar ou pelo menu acessível usa o mesmo PATCH, atualiza a coluna imediatamente e reverte em erro. O quadro recarrega após sucesso ou conflito 409. O novo visual mantém a superfície clara, reduz a densidade dos cartões e recolhe colunas vazias localmente. Os cartões exibem apenas título, número PNCP, situação oficial, prazo vencido e prazo oficial. Há skeleton, estados vazios, erro com nova tentativa e paginação por coluna. As visualizações de calendário e agenda passam a extrair as etapas das colunas do novo contrato do quadro.

**Decisões técnicas:** O BFF usa cookies httpOnly e encaminha o Bearer ao Backend. `companyId` não é enviado nem aceito pelo proxy do quadro. O Backend continua responsável por validar assinatura, vínculo, permissão e etapa. A interface usa a permissão `OPPORTUNITIES_STAGE_MOVE` já refletida pela política de acesso: OWNER e GERENTE podem mover; COLABORADOR lê o quadro. O PATCH recebe `targetStageId`, `expectedUpdatedAt` de `lastActivityAt` e `Idempotency-Key`. Os cursores são opacos e associados à coluna. Após uma movimentação, as páginas adicionais são descartadas e a primeira página é lida de novo. Cores e sombras usam tokens existentes. Os botões de coluna, filtros, prioridade, responsáveis, subtarefas e contadores de tarefa da referência ClickUp não foram incluídos.

**Arquivos afetados:** `features/opportunities/saved-opportunities-board.tsx`, `features/opportunities/saved-opportunities-workspace.tsx`, `features/opportunities/board-view.ts`, `features/opportunities/board-view.test.ts`, `features/opportunities/board-proxy.server.ts`, `features/opportunities/board-proxy.server.test.ts`, `app/api/opportunities/board/route.ts` e `app/api/opportunities/saved/[savedOpportunityId]/stage/route.ts`.

**Comportamento esperado e demonstração:** Acesse `/oportunidades/salvos?visualizacao=kanban` com uma conta vinculada a empresa com assinatura de Oportunidades e editais salvos. Mova um cartão para outra etapa pelo menu ou arrastando; recarregue a página para conferir a persistência. Para uma etapa com mais de 30 editais, use “Carregar mais editais”. Com perfil COLABORADOR, o quadro aparece sem controles de movimentação. Sem vínculo ou autorização, o Backend responde 403 e a tela usa o estado de acesso já existente.

**Validações executadas:** `npm.cmd test -- features/opportunities/board-proxy.server.test.ts features/opportunities/board-view.test.ts features/opportunities/access-policy.test.ts` passou com 12 testes. Os testes do proxy verificam ausência de sessão, isolamento por token sem `companyId`, propagação de 403 e envio de versão/idempotência com propagação de 409. Os testes de projeção verificam agrupamento por etapa, paginação sem duplicatas, movimentação otimista, retorno à etapa original e cartão sem etapa válida. ESLint direcionado aos arquivos alterados passou. `npx.cmd tsc --noEmit` passou. `npm.cmd run build` passou, incluindo TypeScript e geração das rotas Next.js. `git diff --check` passou.

**Limitações:** Não houve sessão real de OWNER, GERENTE, COLABORADOR nem Backend de produção para validação ponta a ponta no navegador. Drag and drop, foco por teclado e estados visuais foram implementados, mas não foram exercitados em navegador nesta execução. As rotas demonstrativas de lista e calendário continuam fora desta integração. O Backend não define uma regra para cartão sem etapa válida no contrato do quadro; se esse caso aparecer, não é criada uma coluna local arbitrária.

## 17/11/2026 — Confirmação e reversão da movimentação otimista

**Contexto:** A movimentação otimista já colocava o cartão na coluna escolhida antes da resposta do PATCH. A página usa o mesmo comando para arrastar e para o menu do cartão.

**Problema:** Um status 200 com corpo vazio ou divergente era tratado como sucesso. Um refetch exibia skeleton global durante a movimentação e podia substituir o cartão pendente. Após duas movimentações do mesmo edital, uma falha precisava retornar à última etapa confirmada pelo servidor.

**Solução:** O cliente valida `savedOpportunityId`, `stageId` e `updatedAt` no retorno do PATCH. Uma confirmação válida atualiza a etapa e a versão locais; erro ou resposta inesperada remove a projeção otimista. Cartões pendentes permanecem projetados durante refetch, e o quadro não exibe skeleton global ao salvar. A falha mostra mensagem curta em português, botão de nova tentativa quando adequado, destaque sutil de reversão e devolução de foco ao cartão. Regiões `aria-live` anunciam sucesso e erro. O 404, 409 e etapa inválida recarregam o quadro. Cada cartão pode ter uma requisição pendente por vez, sem bloquear os demais.

**Decisões técnicas:** A confirmação local usa a versão `updatedAt` devolvida pelo Backend na próxima ação. O proxy diferencia timeout e indisponibilidade de rede por código interno para escolher a mensagem amigável; códigos técnicos não aparecem no toast. O token e a permissão continuam validados pelo Backend. O endpoint usado permanece `PATCH /companies/me/opportunities/saved/{savedOpportunityId}/stage`; não houve mudança no Backend.

**Arquivos afetados:** `features/opportunities/saved-opportunities-board.tsx`, `features/opportunities/board-view.ts`, `features/opportunities/board-view.test.ts`, `features/opportunities/board-move.ts`, `features/opportunities/board-move.test.ts`, `features/opportunities/board-proxy.server.ts` e `features/opportunities/board-proxy.server.test.ts`.

**Comportamento esperado e demonstração:** Em `/oportunidades/salvos?visualizacao=kanban`, mova um edital pelo menu ou arrastando. O cartão aparece de imediato na etapa destino e fica ligeiramente opaco até a confirmação. Em falha, volta à última etapa confirmada, recebe foco e mostra um toast com orientação. Recarregue a página para confirmar que a etapa salva permanece.

**Validações executadas:** `npm.cmd test -- features/opportunities/board-move.test.ts features/opportunities/board-view.test.ts features/opportunities/board-proxy.server.test.ts features/opportunities/access-policy.test.ts` passou com 20 testes. Eles verificam retorno válido/inválido do PATCH, projeção por etapa, cartão pendente durante refetch, segunda movimentação com falha, mensagens para 403/404/409/5xx/rede/timeout e propagação de timeout pelo BFF. ESLint direcionado, `npx.cmd tsc --noEmit`, `npm.cmd run build` e `git diff --check` passaram.

**Limitações:** Não houve Backend real nem navegador autenticado disponível para exercitar drag and drop, retorno de foco e persistência ponta a ponta. O teste de persistência depende de uma sessão real e da leitura posterior do quadro no ambiente integrado.

## 17/11/2026 — Fundo e ocupação da área do Kanban

**Contexto:** A rota de editais salvos usa o shell de Oportunidades com sidebar e header próprios. A visualização Kanban tinha uma área azul ao redor do painel e herdava um limite de 1480px de largura.

**Problema:** O fundo azul e as margens deixavam o quadro menor que o espaço disponível, diferente da referência de ocupação contínua do ClickUp.

**Solução:** Apenas a visualização Kanban passa a usar o fundo escuro definido pelos tokens existentes do sistema, em toda a área abaixo do header e ao lado da sidebar. O quadro ocupa a largura e a altura disponíveis, sem o cartão externo, raio de painel ou limite de largura. As colunas mantêm rolagem horizontal e vertical conforme o espaço da tela. Sidebar, header e outras visualizações não foram modificados.

**Decisões técnicas:** A classe de tema escuro fica no `main` da rota Kanban e não alcança a sidebar, que é irmã desse elemento no shell. A classe `bg-background` substitui o azul do wrapper compartilhado apenas nessa rota. Não foram criados tokens ou cores novos, nem controles ou dados sem suporte no Backend.

**Arquivos afetados:** `app/oportunidades/salvos/page.tsx`, `features/opportunities/saved-opportunities-workspace.tsx` e `features/opportunities/saved-opportunities-board.tsx`.

**Comportamento esperado e demonstração:** Acesse `/oportunidades/salvos?visualizacao=kanban`. O fundo escuro do quadro preenche toda a região de conteúdo; não aparecem faixas azuis ou margens laterais do antigo painel. A sidebar conserva suas cores e disposição. Alterne para agenda ou calendário para conferir que o ajuste é exclusivo do Kanban.

**Validações executadas:** `npx.cmd tsc --noEmit`, ESLint direcionado aos três arquivos alterados, `git diff --check` e `npm.cmd run build` passaram. `npm.cmd test -- features/opportunities/board-move.test.ts features/opportunities/board-view.test.ts features/opportunities/board-proxy.server.test.ts features/opportunities/access-policy.test.ts` passou com 20 testes.

**Limitações:** Não houve validação visual em navegador com uma sessão autenticada nesta execução.

## 17/11/2026 — Sincronização do tema do Kanban

**Contexto:** A visualização Kanban passou a aplicar a classe `.dark` localmente para adotar o fundo de referência.

**Problema:** A classe fixa sobrescrevia os tokens do tema configurado pelo usuário e impedia o Kanban de reagir ao seletor de aparência.

**Solução:** Removida a classe `.dark` local. O fundo continua sem azul e ocupa a área disponível, mas agora usa `--background` e os demais tokens herdados do tema global, reagindo às mudanças de tema.

**Decisões técnicas:** Alteração restrita à classe do `OpportunityPage` da visualização Kanban; sidebar e rotas de outras visualizações não mudam.

**Arquivos afetados:** `app/oportunidades/salvos/page.tsx`.

**Comportamento esperado e demonstração:** Acesse `/oportunidades/salvos?visualizacao=kanban`, altere o tema no seletor do sistema e confirme que o fundo, colunas e cartões acompanham os tokens ativos.

**Validações executadas:** ESLint direcionado ao arquivo da rota e `git diff --check`.

**Limitações:** A alternância visual não foi exercitada no navegador nesta execução.

## 17/11/2026 — Menu de contexto dos cartões

**Contexto:** O Kanban já permitia abrir o edital e mover o cartão pelo botão de opções.

**Problema:** O clique direito não apresentava essas ações como na referência de interface fornecida.

**Solução:** O clique direito no cartão abre um menu com “Abrir edital” e, quando a conta tem permissão, “Mover para...”. O segundo item abre um submenu com todas as etapas ativas retornadas pelo quadro; a etapa atual aparece identificada e indisponível para seleção.

**Decisões técnicas:** O submenu reutiliza o componente de contexto do projeto e a mesma função de movimentação do botão existente. Nenhuma rota ou regra de negócio foi adicionada.

**Arquivos afetados:** `features/opportunities/saved-opportunities-board.tsx`.

**Comportamento esperado e demonstração:** Clique com o botão direito em um cartão na rota `/oportunidades/salvos?visualizacao=kanban`, abra “Mover para...” e escolha uma etapa. A ação usa o PATCH já integrado e mantém os estados de confirmação e erro existentes.

**Validações executadas:** ESLint direcionado e checagem TypeScript.

**Limitações:** Não houve verificação interativa em navegador autenticado nesta execução.

## 17/11/2026 — Bloqueio e arquivamento no menu do Kanban

**Contexto:** O quadro e a movimentação já usavam o Backend. A rota local de bloqueio ainda usava fixture e o arquivamento não estava disponível no cartão.

**Problema:** Faltavam as ações de bloquear, desbloquear e arquivar no fluxo do Kanban.

**Solução:** O menu de contexto e o botão de opções apresentam movimentação, bloqueio/desbloqueio e arquivamento conforme as permissões. Bloquear solicita motivo de 1 a 500 caracteres; arquivar solicita confirmação. As duas ações atualizam o cartão imediatamente e revertem em erro. O bloqueio usa o PATCH real e o arquivamento usa o DELETE autenticado existente.

**Decisões técnicas:** `noticeId` do cartão corresponde ao `procurementId` no serviço do Backend. O proxy codifica a barra com `%2F`; o teste local verifica a URL enviada por Axios, mas não comprova o comportamento de um gateway de produção. O bloqueio recebe `savedOpportunityId`, `blocked`, `reason` e `updatedAt`; o arquivamento retorna 204. Sem `companyId` no cliente. Nenhuma rota fora do escopo foi integrada.

**Arquivos afetados:** `features/opportunities/saved-opportunities-board.tsx`, `features/opportunities/board-view.ts`, `features/opportunities/board-move.test.ts`, `features/opportunities/board-view.test.ts`, `features/opportunities/board-proxy.server.test.ts`, `features/opportunities/opportunities-routes.server.ts` e `app/api/opportunities/saved/[savedOpportunityId]/block/route.ts`.

**Comportamento esperado e demonstração:** Na rota `/oportunidades/salvos?visualizacao=kanban`, abra o menu do cartão. Com permissão de bloqueio, informe um motivo ou desbloqueie; com permissão de arquivamento, confirme a retirada do quadro. O botão de opções abre o mesmo menu do clique direito.

**Validações executadas:** `npx.cmd tsc --noEmit`, ESLint direcionado e `npm.cmd run build` passaram. `npm.cmd test -- features/opportunities/board-proxy.server.test.ts features/opportunities/board-move.test.ts features/opportunities/board-view.test.ts` passou com 17 testes. Os testes verificam corpos de bloqueio e desbloqueio, validação do motivo, e a URL `%2F` enviada pelo proxy no arquivamento.

**Limitações:** Não houve validação com sessão e gateway reais. A posição após falha de arquivamento depende da ordem da resposta já carregada no quadro; arquivamento remoto com `%2F` permanece pendente de validação em ambiente integrado.

## 17/11/2026 — Destino do link do cartão

**Contexto:** A tela dedicada de detalhes do edital do PNCP já está disponível em `/oportunidades/edital/[...externalId]`.

**Problema:** O título do cartão abria `/oportunidades/{id}`, uma rota que não é a tela de detalhes do edital.

**Solução:** O link do cartão agora abre `/oportunidades/edital/{noticeId}`, preservando o identificador PNCP completo.

**Decisões técnicas:** Reutilizada a página existente, sem criar tela ou alterar contrato.

**Arquivos afetados:** `features/opportunities/saved-opportunities-board.tsx`.

**Comportamento esperado e demonstração:** Clique no título de um cartão; a página de detalhes do PNCP abre pela rota `/oportunidades/edital/[...externalId]`.

**Validações executadas:** ESLint direcionado e `git diff --check`.

**Limitações:** A navegação não foi exercitada em navegador autenticado.

## 17/11/2026 — Preservar barra do identificador PNCP na rota de detalhes

**Contexto:** A rota de detalhes PNCP recebe o identificador em segmentos, por exemplo `/oportunidades/edital/07954480000179-1-027246/2026`.

**Problema:** O link codificava o identificador inteiro com `encodeURIComponent`, convertendo a barra anterior ao ano em `%2F`.

**Solução:** O identificador agora é dividido em segmentos, cada segmento é codificado separadamente e os segmentos são unidos novamente com `/`.

**Decisões técnicas:** Mantém-se o `noticeId` original do cartão e a rota existente de detalhes.

**Arquivos afetados:** `features/opportunities/saved-opportunities-board.tsx`.

**Comportamento esperado e demonstração:** Um identificador `07954480000179-1-027246/2026` gera a URL `/oportunidades/edital/07954480000179-1-027246/2026`.

**Validações executadas:** ESLint direcionado e `git diff --check`.

**Limitações:** A navegação final não foi testada em navegador.

## 17/11/2026 — Retorno de detalhes conforme a origem

**Contexto:** Os detalhes PNCP são reutilizados pelo Kanban e pela listagem de editais.

**Problema:** O botão de retorno não distinguia a origem: ao abrir pelo Kanban, o usuário não voltava ao quadro; para acessos pela listagem, era necessário retornar à navegação anterior.

**Solução:** Links de cards do Kanban passam `retorno=kanban` e a página de detalhes retorna ao Kanban de editais salvos. Nas demais entradas, o botão usa o histórico do navegador (`router.back()`).

**Decisões técnicas:** A rota de detalhes e os segmentos do identificador PNCP permanecem iguais. O marcador de origem é uma query string; não adiciona dados ou capacidades de backend.

**Arquivos afetados:** `app/oportunidades/edital/[...externalId]/page.tsx`, `features/editais/edital-detalhe.tsx`, `features/opportunities/saved-opportunities-board.tsx`.

**Comportamento esperado e demonstração:** Abrir um card pelo Kanban e clicar em “Voltar ao Kanban” retorna a `/oportunidades/salvos?visualizacao=kanban`. Abrir detalhes a partir de editais e clicar em “Voltar aos editais” retorna à página anterior.

**Validações executadas:** ESLint direcionado e `git diff --check` passaram.

**Limitações:** O retorno à listagem depende da existência de uma página anterior no histórico do navegador.
