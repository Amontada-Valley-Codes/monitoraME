# Atualizações da branch `ajustes-graficos-modo-analitico`

## 12 de novembro de 2026 — Navegação móvel e retorno ao analítico

**Contexto:** Em telas pequenas, os atalhos da navbar e as opções do perfil ficavam inacessíveis ou pouco organizados. Ao abrir o perfil pelo analítico, também faltava um caminho de volta.

**Alterações:** A navbar e a sidebar distribuem início, pesquisa, compartilhamento e perfil conforme o tamanho da tela. O menu de perfil móvel exibe temas e acesso administrativo conforme a conta. Ao abrir o perfil pelo analítico, a URL atual é preservada e há um botão para retornar à análise.

**Arquivos:** `shared/layout/app-shell.tsx`, `app/globals.css`, `app/perfil/page.tsx`, `features/profile/app.tsx`, `features/profile/company-matching-app.tsx`.

**Validação e demonstração:** ESLint, TypeScript e `git diff --check` passaram para o fluxo de retorno ao analítico. Conferir navbar e menu em tela móvel; pelo analítico, abrir o perfil e usar “Voltar para a análise”.

## 12 de novembro de 2026 — Layout e exportação dos gráficos analíticos

**Contexto:** A apresentação em tabela e as imagens PNG precisavam preservar os dados úteis e corresponder à visualização escolhida.

**Alterações:** A pizza fica centralizada acima dos indicadores quando o gráfico vizinho está em tabela. A tabela de elementos de despesas mostra categoria e valor total sem legenda duplicada. A cópia PNG respeita o modo gráfico ou tabela; no modo gráfico preserva o gráfico original, eixos e legenda. A exportação de participação por porte inclui cores, nomes, percentuais, valores e total, com os indicadores distribuídos ao lado do donut.

**Arquivos:** `shared/components/chart-panel.tsx`, `shared/components/copy-chart-button.tsx`, `features/analytics/components/overview-sections.tsx`, `features/analytics/components/charts.tsx`, `features/analytics/pages/dashboard.tsx`, `app/globals.css`.

**Validação e demonstração:** ESLint e `tsc --noEmit` passaram na revisão da exportação. Alternar os cards entre gráfico e tabela e copiar PNG da evolução e da participação por porte.

## 12 de novembro de 2026 — Navegação lateral de oportunidades

**Contexto:** Os links e grupos da sidebar de oportunidades estavam visualmente apertados em comparação com o modo analítico.

**Alterações:** Aumentado o espaçamento interno horizontal e vertical, a distância entre links e as margens entre seções. As regras são limitadas à sidebar de oportunidades e preservam os estados móvel e recolhido.

**Arquivos:** `features/opportunities/components/opportunity-sidebar.tsx`, `app/globals.css`.

**Validação e demonstração:** ESLint e `git diff --check` passaram. Conferir a sidebar em telas móveis e desktop, aberta e recolhida.

## 12 de novembro de 2026 — Agenda pessoal e cores do tema

**Contexto:** O resumo da agenda lançava erro ao formatar o intervalo; anotações locais não eram separadas por perfil e suas cores tinham contraste inadequado.

**Alterações:** Corrigida a combinação inválida de opções de `Intl.DateTimeFormat`. As anotações são separadas por perfil autenticado neste navegador e exibem o nome da conta. O cartão usa a cor temática dos ícones e texto `primary-foreground` para contraste nos temas claro e escuro.

**Arquivos:** `features/opportunities/saved-opportunities-workspace.tsx`.

**Validação e demonstração:** ESLint, TypeScript e `git diff --check` passaram nas revisões correspondentes. Abrir Editais salvos → Agenda, criar uma anotação e alternar o modo e a cor do tema.

**Limitação:** As tarefas continuam salvas no `localStorage`; não existe endpoint de backend para sincronizá-las entre dispositivos.

## 12 de novembro de 2026 — Contraste do contador de notificações

**Contexto:** O número do badge de notificações ficava escuro demais sobre o fundo colorido no tema claro.

**Alterações:** Mantido o fundo `brand`; o número agora usa `primary-foreground`, igual ao texto da anotação da agenda.

**Arquivos:** `features/opportunities/components/notification-bell.tsx`.

**Validação e demonstração:** ESLint e `git diff --check` passaram. Conferir o contador nos modos claro e escuro.
# Atualização de 13 de novembro de 2026 — Prerender da página de perfil

**Contexto:** O build de produção falhava em `/perfil` porque a leitura assíncrona de `searchParams` ocorria antes de qualquer limite de Suspense, impedindo o Next.js 16 com Cache Components de concluir o prerender.

**Alteração:** A leitura dos parâmetros foi movida para um componente assíncrono renderizado dentro de `<Suspense>`. O valor `returnTo` continua sendo encaminhado à tela de perfil, e o fallback mantém um espaço acessível enquanto o conteúdo dinâmico é resolvido.

**Arquivos:** `app/perfil/page.tsx`, `docs/branch-updates/ajustes-graficos-modo-analitico.md`.

**Comportamento esperado:** `/perfil` pode gerar o shell estático e completar o conteúdo dependente de query string em streaming, mantendo o destino de retorno quando fornecido.

**Validação:** `npm.cmd run build` passou (exit code 0); `/perfil` foi gerada como rota de prerender parcial (`◐`).

**Limitações e demonstração:** A validação cobre o build; a navegação com `returnTo` deve ser conferida abrindo `/perfil?returnTo=%2Fanalytics` e usando o retorno da tela.
