# Integração da caixa de notificações — feat-notifications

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
