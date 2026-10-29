# Registro de implementação e QA — módulo de oportunidades

Última atualização: 27 de outubro de 2026.

Este documento consolida as alterações de interface, responsividade e comportamento realizadas no módulo de oportunidades. Os dados apresentados permanecem demonstrativos e centralizados em fixtures tipadas enquanto as APIs definitivas não estão disponíveis.

## Estrutura compartilhada

- A navegação lateral passou a reunir descoberta, oportunidades compatíveis, minhas oportunidades, itens salvos e central de notificações.
- A identidade visual da landing page foi aplicada à sidebar, com variantes de logo para os temas claro e escuro.
- O shell responsivo e o provedor de rolagem foram ajustados para permitir o scroll normal das páginas sem competir com regiões internas interativas.
- Elementos recorrentes foram extraídos para componentes reutilizáveis baseados nos padrões shadcn/ui existentes.

## Pesquisa e comandos por voz

- O campo de pesquisa foi compactado e, no celular, abre a partir de um ícone.
- A escuta por voz usa um modal integrado à tela, com fundo escurecido, resposta visual discreta no microfone e barras verticais que reagem enquanto há fala.
- A transcrição remove pontuação final antes de preencher a pesquisa.
- O texto falado é preservado; sugestões compatíveis são exibidas separadamente e só substituem a consulta quando o usuário as escolhe.
- A associação entre fala e opções usa aliases normalizados, sem alterar silenciosamente palavras como “calendário” para outra intenção.

## Oportunidades compatíveis

- Nova rota: `/oportunidades/compativeis`.
- A tela combina perfil da empresa, filtros e cards de editais compatíveis.
- Cada resultado demonstra o grau de compatibilidade e seus motivos, sem recalcular critérios oficiais no cliente.

## Notificações

- A central ganhou pesquisa por título, filtros temporais laterais e layout responsivo.
- O popover do sino exibe até seis notificações visíveis, reduz a própria altura quando há menos itens e usa scroll quando necessário.
- O popover fecha ao selecionar uma notificação ou abrir a central.
- O estado de leitura é compartilhado entre sino e central, com inicialização segura para SSR para evitar divergência de hidratação.
- Nova rota de detalhe: `/oportunidades/notificacoes/[id]`, com contexto, itens relacionados e ação final para o destino apropriado.
- A tela de detalhe não envia propostas nem substitui a publicação oficial.

## Minhas oportunidades

- Os KPIs foram redesenhados com cards mais compactos, ícones menores, números em destaque e indicadores de progresso.
- O Kanban foi ajustado para telas móveis: espaçamento externo reduzido, cards mais baixos e colunas dimensionadas para mostrar uma coluna inteira e parte da próxima.
- O conteúdo continua horizontalmente navegável por toque sem criar overflow indevido na página.

## Calendário e agenda

- A semana começa no domingo.
- No celular, calendário e agenda trabalham com sete dias por vez.
- O calendário não possui scroll interno nem troca de mês pela roda; cada dia mostra no máximo um edital e os demais aparecem ao selecionar a data.
- A troca de mês pelos controles usa uma transição curta e respeita preferência por movimento reduzido.
- A agenda móvel ocupa a largura disponível, usa cabeçalhos compactos e apresenta uma grade horária de sete colunas.
- No celular, os cabeçalhos mostram somente o número do dia e o controle “Hoje” é substituído pelo nome do mês, sem borda.

## Componentes e rotas relevantes

- `features/opportunities/components/opportunity-sidebar.tsx`: shell e navegação.
- `features/opportunities/components/opportunity-ui.tsx`: peças visuais compartilhadas.
- `features/opportunities/matching-page.tsx`: composição da tela de matching.
- `features/opportunities/notifications-page.tsx`: central de notificações.
- `features/opportunities/notification-detail-page.tsx`: detalhamento de uma notificação.
- `features/opportunities/portfolio-page.tsx`: minhas oportunidades e KPIs.
- `features/opportunities/saved-opportunities-workspace.tsx`: calendário e agenda.
- `features/opportunities/voice-command-suggestions.ts`: normalização e sugestões por voz.
- `app/globals.css`: ajustes responsivos e transições compartilhadas.

## Verificações

- ESLint executado nos arquivos alterados do módulo.
- Testes unitários das oportunidades executados, incluindo transcrição e sugestões por voz.
- `git diff --check` usado para validar espaços e marcadores de conflito.
- A checagem TypeScript global pode ser afetada por artefatos gerados em `.next`; falhas desse tipo devem ser registradas separadamente do código-fonte.

## Limitações conhecidas

- Matching, notificações e indicadores exibidos em demonstração não representam resultados oficiais do PNCP.
- O reconhecimento de voz depende do suporte e da permissão de microfone do navegador.
- A validação visual completa ainda deve incluir navegador real, diferentes densidades de tela e tecnologias assistivas.
- A integração definitiva deve substituir os repositórios mockados por serviços tipados sem mover regras autoritativas para os componentes.

## Resultado

As principais jornadas do módulo estão componentizadas, responsivas e conectadas entre si, mantendo separação entre apresentação, estado interativo e dados demonstrativos.
