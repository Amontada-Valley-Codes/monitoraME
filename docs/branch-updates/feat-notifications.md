# Integração da caixa de notificações — feat-notifications

## 2026-11-23 — Rolagem das recomendações

**Contexto:** A tela `/oportunidades/compativeis` mostrava os cards juntos e usava botões de página anterior/próxima. A listagem pública `/oportunidades` já usa carregamento progressivo com observador de interseção.

**Problema:** A paginação substituía a lista visível e os cards não tinham separação suficiente. Em listas longas, voltar ao início exigia rolagem manual.

**Solução:** A consulta passou a usar `useInfiniteQuery` com `page` e `per_page` do contrato de `GET /companies/me/matching-recommendations`. Uma sentinela a 300 px do fim carrega a próxima página e mantém as anteriores. Os cards têm espaçamento vertical. Após 500 px de rolagem no contêiner principal, surge um botão fixo à direita que volta ao topo.

**Decisões técnicas:** O mesmo padrão de `IntersectionObserver` da listagem inicial foi aplicado diretamente no componente, com margem de 300 px. Erro ao buscar página seguinte mantém as recomendações já exibidas e oferece nova tentativa; há também botão “Carregar mais”. Itens repetidos entre páginas são deduplicados por edital e versão de perfil. O botão respeita preferência de movimento reduzido.

**Arquivos afetados:** `features/opportunities/matching-page.tsx` e este registro.

**Comportamento esperado:** O usuário percorre uma lista contínua de recomendações, com separação clara entre editais. Ao rolar mais de 500 px, pode voltar ao início pelo botão lateral.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint do componente, `node node_modules/next/dist/bin/next build` e `git diff --check` passaram.

**Limitações e demonstração:** A interação depende de uma sessão com mais de uma página de recomendações. A validação visual com dados reais requer Backend autenticado. Para demonstrar, abrir `/oportunidades/compativeis`, rolar até o fim da primeira página, verificar o carregamento da próxima e usar “Voltar ao topo”.

## 2026-11-23 — Explicações legíveis das recomendações

**Contexto:** A seção expandida de `/oportunidades/compativeis` ainda mostrava textos do Pipeline como `category match`, `eligibility deadline`, `lexical` e `semântico calibrado`. A pessoa precisava interpretar códigos e métricas para entender a recomendação.

**Problema:** Os detalhes exibidos eram tecnicamente fiéis, mas não explicavam claramente por que o edital apareceu nem quais dados foram considerados. O limite de cinco evidências também ocultava as demais.

**Solução:** As justificativas conhecidas agora têm título e frase explicativa em português. As evidências de situação, prazo, porte, categoria, objeto, itens, CNAE e entrega são apresentadas com linguagem simples. O prazo é convertido para o horário de Brasília. As cinco primeiras evidências aparecem inicialmente; as demais ficam acessíveis em “Ver mais”. A ausência da fonte do porte continua explícita.

**Decisões técnicas:** A apresentação usa os códigos e detalhes recebidos, sem alterar score, elegibilidade ou o matching. Campos desconhecidos recebem uma explicação neutra, sem inventar a causa da recomendação. A interpretação fica em funções puras para facilitar validação.

**Arquivos afetados:** `features/opportunities/matching-page.tsx`, `features/opportunities/matching-explanations.ts`, `features/opportunities/matching-explanations.test.ts` e este registro.

**Comportamento esperado:** A empresa entende a relação entre seu perfil e o edital sem precisar ler métricas internas. Pode expandir os demais dados considerados quando desejar.

**Validações executadas:** Os quatro testes de `matching-explanations.test.ts`, TypeScript, lint, `git diff --check` e build de produção passaram.

**Limitações e demonstração:** Os critérios futuros que ainda não têm texto específico aparecem como informação complementar genérica. A renderização com uma conta real não foi verificada nesta execução. Abrir um edital em `/oportunidades/compativeis`, expandir “Ver detalhes da análise” e depois “Ver mais dados considerados”.

## 2026-11-23 — Apresentação das recomendações de matching

**Contexto:** Após a integração de `GET /companies/me/matching-recommendations`, a tela `/oportunidades/compativeis` passou a receber snapshots completos do Pipeline. A captura enviada pelo usuário mostrou títulos extensos, score com muitas casas decimais e blocos de justificativas e evidências serializados como JSON.

**Problema:** O card crescia por várias telas, dificultava a leitura das recomendações e expunha códigos internos sem contexto.

**Solução:** O título foi limitado a três linhas com quebra de palavras; o score é formatado com até uma casa decimal. Motivos e avisos agora têm rótulos legíveis. Justificativas e evidências aparecem em seção expansível, com até cinco itens de cada tipo e contagem quando houver mais. O link oficial e o estado de elegibilidade permanecem visíveis.

**Decisões técnicas:** A apresentação não recalcula score nem elegibilidade; usa os valores recebidos do Backend. Dados opcionais de evidência são lidos defensivamente para manter compatibilidade com snapshots de formatos diferentes. Nenhuma rota ou permissão foi alterada nesta correção visual.

**Arquivos afetados:** `features/opportunities/matching-page.tsx` e este registro.

**Comportamento esperado:** A lista de editais compatíveis fica compacta e legível em telas grandes e pequenas. Detalhes técnicos só ocupam espaço quando o usuário os expande.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint do componente, `git diff --check` e `node node_modules/next/dist/bin/next build` passaram. A revisão visual com Playwright não foi executada porque não havia servidor local nas portas 3000, 3001 ou 3002.

**Limitações e demonstração:** Sem uma sessão autenticada e um servidor local, não houve inspeção visual interativa com dados reais. Para demonstrar, abrir `/oportunidades/compativeis` com uma empresa autorizada, conferir o tamanho dos cards e expandir “Ver detalhes da análise”.

## 2026-11-23 — Integração das rotas públicas de matching

**Contexto:** O guia `integracao-matching-frontend.md` descreve as rotas empresariais do Backend para perfil, submissão e recomendações. A tela `/oportunidades/compativeis` ainda consumia o feed `/companies/me/matches`, com contrato distinto do guia.

**Problema:** As recomendações já tinham proxy e serviço, mas não apareciam na tela. Os proxies de perfil e oportunidades reduziam erros HTTP a `message`, descartando `pending` e `codes` úteis para corrigir o perfil.

**Solução:** A tela passou a consumir `GET /api/opportunities/matching-recommendations`, encaminhado a `GET /companies/me/matching-recommendations`, com paginação. A submissão continua em `POST /api/opportunities/matching-profile/submit`, encaminhado a `POST /companies/me/matching-profile/submit`. Os proxies agora preservam campos estruturados dos erros do Backend. O contrato de resposta do perfil consolidado e da submissão foi tipado no serviço.

**Decisões técnicas:** `/api/companies/me/matching-profile` (GET/PATCH), `/api/companies/me/matching-offerings` (GET/PATCH) e `/api/companies/me/matching-preferences` (GET/PATCH) continuam disponíveis na tela `/oportunidades/perfil`, que usa a edição separada já existente. Nenhum PATCH submete o perfil. A tela de matching usa os valores de score, compatibilidade, elegibilidade, motivos, avisos e evidências recebidos do Backend. Lista vazia não indica conclusão do job. Rotas internas do Pipeline e administrativas não são usadas.

**Arquivos afetados:** `features/opportunities/matching-page.tsx` (tela `/oportunidades/compativeis`); `features/opportunities/opportunities-api.ts` (cliente de recomendações e submissão); `features/opportunities/opportunities-routes.server.ts` (proxy `/api/opportunities/*`); `features/profile/infrastructure/company-profile-routes.server.ts` (proxy `/api/companies/me/*`); `features/profile/infrastructure/company-profile-routes.server.test.ts`; `features/profile/services/company-matching.service.ts` (serviço da tela `/oportunidades/perfil`); este registro.

**Comportamento esperado:** A empresa autenticada vê recomendações paginadas de sua conta e abre o edital na publicação oficial. Ao solicitar nova avaliação, vê o estado de agendamento ou processamento; erros de perfil incompleto exibem os campos pendentes. Permissões e plano continuam validados pelo Backend.

**Validações executadas:** `git diff --check`, `node node_modules/typescript/bin/tsc --noEmit` e lint dos arquivos de código alterados passaram. `node node_modules/vitest/vitest.mjs run features/profile/infrastructure/company-profile-routes.server.test.ts` passou (4 testes). `node node_modules/next/dist/bin/next build` passou.

**Limitações e demonstração:** Sem sessão real do Backend, a integração HTTP ao vivo não foi confirmada. Entrar com uma empresa autorizada, abrir `/oportunidades/perfil`, editar e salvar um campo; depois usar “Salvar alterações” para submeter. Abrir `/oportunidades/compativeis` e atualizar a lista para observar as recomendações e o link oficial.

## 2026-11-22

**Contexto:** A área `/oportunidades` tinha um sino e uma central alimentados por fixtures, com leitura apenas em `sessionStorage`. O Backend disponibilizou `GET /notifications`, `PATCH /notifications/{id}/read` e `PATCH /notifications/read-all`.

**Problema:** O contador e a lista não refletiam a conta autenticada; o popover usava uma apresentação demonstrativa diferente da referência visual.

**Solução:** Foram criadas rotas internas de proxy com Bearer obtido do cookie httpOnly e sem cache privado. O contexto da área agora consulta a primeira página do Backend, mostra `unreadCount` global e reconcilia lista e contador após cada PATCH. O sino usa cabeçalho, linhas com ícone, ponto de não lida, horário, ação de marcar todas e rodapé para a central, seguindo a referência. A central usa paginação e filtro `unreadOnly` do contrato. Comunicados sem destino não recebem link; `MATCH_FOUND` só abre uma rota interna válida de oportunidades. A antiga URL de detalhe demonstrativo redireciona à central.

**Decisões técnicas:** A rota administrativa de publicação não faz parte desta tela. Exclusão, busca e categorias simuladas foram removidas da central porque não constam no contrato. A página pública não consulta notificações para visitantes. As oportunidades restantes continuam com dados demonstrativos identificados no módulo.

**Arquivos afetados:** `app/api/notifications/`, `app/oportunidades/notificacoes/[id]/page.tsx`, `features/opportunities/notification-context.tsx`, `features/opportunities/components/notification-bell.tsx`, `features/opportunities/notifications-page.tsx`, `features/opportunities/notifications-api.ts` e teste correspondente.

**Comportamento esperado:** Usuário autenticado vê avisos da própria conta e o total real de não lidas; erros e lista vazia são apresentados sem dados inventados. Visitante recebe chamada para entrar. Leitura individual e em massa atualizam os dados após a resposta do Backend.

**Validações:** `node node_modules/typescript/bin/tsc --noEmit` passou; lint dos arquivos alterados passou; `node node_modules/vitest/vitest.mjs run features/opportunities/notifications-api.test.ts` passou (3 testes); `node node_modules/next/dist/bin/next build` passou.

**Limitações e demonstração:** Sem Backend autenticado disponível nesta execução, não foi possível validar respostas reais. Para demonstrar, entrar em uma conta com notificações, abrir `/oportunidades`, clicar no sino, marcar uma ou todas como lidas e abrir a central pelo rodapé.

## 2026-11-22 — Correção da checagem TypeScript

**Contexto e problema:** O CI apontou `TS2339` em `notification-context.tsx`: `AccountMeDto` contém `name` e `email`, mas a dependência do efeito usava `account.id`.

**Solução e decisão técnica:** A dependência agora usa `account.email`, campo existente no contrato, para atualizar a caixa quando a conta da sessão muda. Também foram corrigidas as mensagens de erro que haviam perdido a codificação dos acentos.

**Arquivos afetados:** `features/opportunities/notification-context.tsx` e este registro.

**Comportamento esperado:** A caixa atualiza ao mudar de conta e a checagem TypeScript não encontra acesso a campo inexistente.

**Validações e limitações:** `node node_modules/typescript/bin/tsc --noEmit`, lint do contexto e `git diff --check` passaram. Não houve teste com uma sessão real do Backend. Para demonstrar, entrar em duas contas distintas e verificar que a caixa mostra os dados da conta ativa.
