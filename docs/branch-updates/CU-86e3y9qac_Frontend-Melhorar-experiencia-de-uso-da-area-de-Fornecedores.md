# Atualizações da branch — Fornecedores do Analítico

## 2026-11-03 — Refinamento da listagem de fornecedores

### Contexto

A área de Fornecedores do Analítico já permitia filtrar, ordenar e abrir o perfil de fornecedores presentes nas despesas públicas. A experiência, porém, dependia de uma tabela densa mesmo em telas pequenas e não mostrava claramente quais filtros avançados estavam aplicados.

### Problema

- A leitura da tabela era inadequada em dispositivos móveis.
- Filtros de porte, origem e elemento de despesa ficavam ocultos após o fechamento do painel lateral.
- O carregamento inicial bloqueava a tela inteira e não antecipava a estrutura dos resultados.
- A relação entre fornecedor, quantidade de despesas, valor e atuação territorial exigia leitura horizontal.

### Solução

- Mantida a tabela ordenável em desktop, preservando densidade e comparação entre linhas.
- Criada uma apresentação em cartões para mobile, com nome, documento, porte, origem, quantidade de despesas, valor final, municípios e período de movimentação.
- Adicionados chips removíveis para os filtros avançados ativos e uma ação para limpar todos.
- Substituído o carregamento global inicial por um skeleton contextual da lista.
- Reforçada a semântica da paginação com elemento `nav`, rótulo acessível e destaque dos valores exibidos.
- Preservado o aviso e o bloqueio de navegação quando o documento do fornecedor é parcial.
- Corrigido o breadcrumb do shell para identificar **Fornecedores** em vez de manter **Visão geral** nas subseções do Analítico.

### Decisões técnicas

- Nenhuma regra de negócio, contrato de API, permissão ou cálculo financeiro foi alterado.
- A URL continua sendo a fonte de verdade dos filtros e da paginação.
- Os cartões móveis reutilizam os mesmos dados tipados da resposta da lista; não há dados calculados apresentados como oficiais.
- Foram usados apenas componentes, tokens semânticos e ícones já disponíveis no design system.
- A tabela passa a ser exibida a partir do breakpoint `lg`; abaixo dele, a lista usa cartões com alvo de toque abrangendo todo o fornecedor navegável.

### Arquivos afetados

- `features/analytics/pages/suppliers.tsx`
- `shared/layout/app-shell.tsx`
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md`

### Comportamento esperado

- Em desktop, usuários podem comparar e ordenar fornecedores pela tabela.
- Em mobile, cada fornecedor aparece como cartão legível sem rolagem horizontal.
- Filtros avançados aplicados aparecem abaixo da busca e podem ser removidos individualmente.
- Carregamento, erro e ausência de resultados possuem tratamentos visuais distintos.
- Fornecedores com documento completo abrem o perfil; documentos parciais permanecem identificados como indisponíveis.

### Validações executadas

- `npm.cmd exec eslint -- features/analytics/pages/suppliers.tsx features/analytics/suppliers` — concluído sem erros.
- `npm.cmd exec vitest -- run features/analytics/suppliers` — 3 arquivos e 33 testes aprovados.
- `npm.cmd exec tsc -- --noEmit` — concluído sem erros após a regeneração dos tipos pelo build (a primeira execução encontrou uma referência obsoleta no cache `.next`).
- `npm.cmd run build` — compilação e TypeScript concluídos; a coleta de dados das páginas foi bloqueada porque `BACKEND_API_URL` não está configurada no ambiente de produção local, afetando rotas administrativas fora deste escopo.
- `playwright-cli` com Microsoft Edge — lista validada em `1440 × 1000` e `390 × 844`, incluindo tabela desktop, cartões mobile, conteúdo longo, documento parcial, painel de filtros, aplicação e remoção de chips, foco por teclado, estado vazio e erro 503. Nenhum erro inesperado de console foi encontrado; o único 503 registrado foi provocado para validar o estado de falha.

### Limitações

- O build completo depende de `BACKEND_API_URL` para coletar as rotas administrativas em modo de produção.

### Como demonstrar

1. Acesse `/analitico/fornecedores` com uma sessão e nível de acesso compatíveis.
2. Altere exercício e município e abra **Mais filtros**.
3. Aplique filtros de porte, origem ou elemento e observe os chips removíveis.
4. Reduza a viewport para menos de `1024px` e confirme a troca da tabela por cartões.
5. Abra um fornecedor com documento completo e confirme que os filtros do recorte seguem para o perfil.
6. Limpe ou restrinja os filtros para conferir, respectivamente, a recuperação e o estado sem resultados.

## 2026-11-03 — Listagem pública de oportunidades

### Contexto

A rota `/oportunidades` deve funcionar como área pública de descoberta de editais, enquanto recursos personalizados continuam dependentes de cadastro e assinatura.

### Problema

Visitantes eram redirecionados pelo proxy antes da renderização e, adicionalmente, o layout aplicava os gates de cadastro e assinatura sobre todas as rotas do módulo. Isso impedia abrir e trabalhar na listagem pública.

### Solução

- Liberada a navegação anônima somente em `/oportunidades`.
- Criado um boundary de acesso que não aplica gates à listagem pública.
- Mantidos os gates nas rotas de detalhes, compatibilidade, carteira, salvos, notificações e perfil.
- Mantida a renovação de sessão no proxy quando cookies existentes estiverem presentes.
- Adicionado teste da política pública/restrita do módulo.

### Decisões técnicas

- A exceção pública é exata e não usa `startsWith`, evitando liberar todas as subrotas por acidente.
- O shell visual e os providers demonstrativos continuam compartilhados entre a listagem pública e as áreas restritas.
- A autorização de operações privadas continua sendo responsabilidade do backend; a mudança afeta apenas a visualização da listagem.

### Arquivos afetados

- `proxy.ts`
- `app/oportunidades/layout.tsx`
- `features/opportunities/access.ts`
- `features/opportunities/access.test.ts`
- `features/opportunities/opportunities-access-boundary.tsx`

### Comportamento esperado

- Um visitante abre `/oportunidades` sem redirecionamento e visualiza a listagem.
- Um visitante que tenta abrir `/oportunidades/salvos`, `/oportunidades/carteira` ou outra subrota restrita continua no fluxo de acesso/cadastro.
- Usuários autenticados continuam usando o mesmo shell e os mesmos recursos compatíveis com seu acesso.

### Validações executadas

- `npm.cmd exec eslint -- proxy.ts app/oportunidades/layout.tsx features/opportunities/access.ts features/opportunities/access.test.ts features/opportunities/opportunities-access-boundary.tsx` — concluído sem erros.
- `npm.cmd exec vitest -- run features/opportunities/access.test.ts` — 8 casos aprovados.
- `npm.cmd exec tsc -- --noEmit` — concluído sem erros.
- `playwright-cli` com Microsoft Edge e cookies limpos — `/oportunidades` exibiu a listagem pública; `/oportunidades/salvos` redirecionou para `/?cta=lead&returnTo=%2Foportunidades%2Fsalvos`.

### Limitações

- A listagem ainda usa dados explicitamente demonstrativos, conforme a implementação existente; esta alteração não integra nem modifica a API do PNCP.

### Como demonstrar

1. Abra uma janela anônima e acesse `/oportunidades`.
2. Confirme que a listagem é exibida sem exigir login ou assinatura.
3. Na mesma janela, acesse `/oportunidades/salvos`.
4. Confirme que a área personalizada continua protegida.

## 2026-11-03 — Personalização de temas em Oportunidades

### Contexto

O módulo de Oportunidades precisava oferecer uma seleção de aparência inspirada na experiência de personalização apresentada como referência, mas reduzida exclusivamente a temas e preparada para reutilização futura no Analítico.

### Problema

- O produto permitia apenas alternar diretamente entre claro e escuro pelo botão global.
- Não havia seleção explícita de modo automático nem personalização da cor de destaque.
- O menu da empresa não oferecia acesso à personalização visual.

### Solução

- Criado um diálogo reutilizável de personalização com somente duas áreas: **Aparência** e **Cor de destaque**.
- Adicionados os modos Claro, Escuro e Automático, com prévias visuais próprias.
- Adicionadas nove cores de destaque: Azul MonitoraME, Violeta, Azul-petróleo, Rosa, Laranja, Anil, Menta, Bronze e Grafite.
- Adicionada a opção **Temas** ao menu do perfil da empresa em Oportunidades.
- Persistidas as preferências no armazenamento local e reaplicadas após recarregar a página.
- Estendidos os tokens semânticos de destaque para botões, foco, sidebar e série principal de gráficos.

### Decisões técnicas

- `ThemeCustomizer` não depende do shell de Oportunidades e pode ser reutilizado no Analítico.
- A personalização altera tokens semânticos; componentes consumidores não recebem cores literais novas.
- Cores de estado, fundos e legibilidade permanecem estáveis; somente os tokens de ênfase visual são remapeados.
- As escolhas são aplicadas imediatamente, sem botão de salvar, e continuam restritas ao navegador atual.
- A janela não reproduz abas ou seções da referência que não pertencem ao escopo solicitado.

### Arquivos afetados

- `components/theme-provider.tsx`
- `components/theme-customizer.tsx`
- `features/opportunities/components/opportunity-sidebar.tsx`
- `shared/styles/tokens.css`

### Comportamento esperado

- A opção **Temas** aparece no menu da empresa, abaixo de **Perfil da empresa**.
- O diálogo se adapta a desktop e mobile e permite rolagem quando necessário.
- O modo e a cor selecionados atualizam imediatamente a interface.
- A seleção continua ativa após recarregar ou voltar ao módulo.

### Validações executadas

- `npm.cmd exec eslint -- components/theme-provider.tsx components/theme-customizer.tsx features/opportunities/components/opportunity-sidebar.tsx` — concluído sem erros.
- `npm.cmd exec tsc -- --noEmit` — concluído sem erros.
- `playwright-cli` com Microsoft Edge em `1440 × 1000` e `390 × 844` — menu, diálogo, rolagem mobile, seleção de aparência e seleção de cor verificadas sem erros de console.
- Persistência verificada após recarregar: `theme=dark`, classe `dark`, `accent-theme=violet` e `data-accent=violet` permaneceram aplicados.

### Limitações

- As preferências são locais ao navegador e ainda não são sincronizadas com a conta no backend.

### Como demonstrar

1. Acesse `/oportunidades`.
2. Abra o menu da empresa no rodapé da barra lateral.
3. Selecione **Temas**.
4. Escolha outro modo de aparência e outra cor de destaque.
5. Recarregue a página e confirme que as escolhas foram preservadas.

## 2026-11-03 — Perfil demonstrativo de Oportunidades público

### Contexto

A tela de perfil da empresa em Oportunidades precisa ficar acessível durante a construção e revisão da experiência, assim como a listagem pública do módulo.

### Problema

Embora `/oportunidades` já estivesse pública, `/oportunidades/perfil` ainda era interceptada pelo proxy e substituída pelos gates de cadastro e assinatura no layout.

### Solução

- Adicionada `/oportunidades/perfil` à política explícita de rotas públicas do módulo.
- Mantida a decisão em uma função compartilhada pelo proxy e pelo boundary visual.
- Atualizados os testes para cobrir as variantes com e sem barra final.

### Decisões técnicas

- A liberação continua baseada em caminhos exatos; nenhuma subrota adicional é aberta por prefixo.
- A tela atual usa fixtures demonstrativas e informa essa condição visualmente; nenhum dado real de empresa foi tornado público.
- Carteira, salvos, compatibilidade, notificações e detalhes continuam protegidos.

### Arquivos afetados

- `features/opportunities/access.ts`
- `features/opportunities/access.test.ts`
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md`

### Comportamento esperado

- Visitantes podem abrir `/oportunidades/perfil` sem redirecionamento.
- O perfil demonstrativo aparece dentro do shell de Oportunidades.
- As demais áreas personalizadas continuam exigindo o fluxo de acesso correspondente.

### Validações executadas

- `npm.cmd exec eslint -- features/opportunities/access.ts features/opportunities/access.test.ts` — concluído sem erros.
- `npm.cmd exec vitest -- run features/opportunities/access.test.ts` — 9 casos aprovados.
- `npm.cmd exec tsc -- --noEmit` — concluído sem erros.
- `playwright-cli` com Microsoft Edge e cookies limpos — `/oportunidades/perfil` permaneceu na rota e exibiu o painel **Informações da empresa**; `/oportunidades/salvos` continuou redirecionando para o fluxo de acesso.

### Limitações

- A liberação é adequada à fixture demonstrativa atual. Antes de conectar dados reais, a política de exposição do perfil deverá ser revisada conforme LGPD e regras de acesso.

### Como demonstrar

1. Limpe os cookies ou abra uma janela anônima.
2. Acesse `/oportunidades/perfil` e confirme a renderização do perfil demonstrativo.
3. Acesse `/oportunidades/salvos` e confirme que a proteção continua ativa.

## 2026-11-03 — Correção da composição do seletor de país

### Contexto

O formulário público de captura de lead usa `PhoneInput`, que combina um botão de seleção de país com um popover do Base UI.

### Problema

O `PopoverTrigger` renderizava um elemento `<button>` próprio envolvendo o componente `Button` usado pelo seletor de país. A estrutura resultante continha um botão dentro de outro botão, gerando erro de console, HTML inválido e risco de comportamento inconsistente para teclado e tecnologias assistivas.

### Solução

- Configurado `PopoverTrigger` com `asChild` no seletor de país.
- O botão existente passa a ser o próprio gatilho do popover, sem elemento interativo adicional ao redor.

### Decisões técnicas

- A correção segue o padrão já adotado pelos demais usos de `PopoverTrigger` no projeto.
- Nenhuma propriedade, validação ou comportamento do campo de telefone foi alterado.
- A mudança ficou restrita à composição dos elementos DOM.

### Arquivos afetados

- `components/phone-input.tsx`
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md`

### Comportamento esperado

- O seletor de país continua abrindo a lista normalmente.
- O DOM contém apenas um botão como gatilho.
- O console não apresenta o erro `button cannot contain a nested button`.

### Validações executadas

- `npm.cmd exec eslint -- components/phone-input.tsx shared/auth/lead-capture-form-card.tsx` — concluído sem erros.
- `npm.cmd exec tsc -- --noEmit` — concluído sem erros.
- `playwright-cli` com Microsoft Edge — modal de lead aberto, seletor `BR` acionado e popover exibido.
- Inspeção do DOM retornou `0` para `document.querySelectorAll('button button').length` antes e depois da abertura do popover.
- Console do navegador verificado sem erros.

### Limitações

- A correção cobre a composição estrutural do gatilho. A tradução dos textos internos da lista de países permanece como estava e não fez parte desta alteração.

### Como demonstrar

1. Abra a página inicial e acione o modal de cadastro de interesse.
2. Localize o campo de telefone.
3. Abra o seletor de país e confirme o funcionamento da lista.
4. Verifique que não há erro de botão aninhado no console.

## 2026-11-03 — Opt-out de navegação instantânea nas páginas protegidas de Oportunidades

### Contexto

As páginas personalizadas de Oportunidades são envolvidas por gates de cadastro e assinatura. Dependendo da sessão e do nível de acesso, esses gates podem substituir o conteúdo da página antes que o segmento seja renderizado.

### Problema

O Next.js 16.4.3 tentou validar a navegação instantânea de `/oportunidades/carteira`, mas não conseguiu observar o segmento `app/oportunidades/carteira/page.tsx` porque ele foi omitido durante a renderização pelo gate de acesso. O framework exibiu o erro `instant-unrendered-segment` no ambiente de desenvolvimento.

### Solução

- Adicionado `export const instant = false` às páginas protegidas de Oportunidades que podem ser substituídas pelos gates.
- Mantidas as páginas públicas `/oportunidades` e `/oportunidades/perfil` sob a validação padrão de navegação instantânea.

### Decisões técnicas

- O opt-out foi declarado em cada `page.tsx` protegido, pois o Next.js valida segmentos descendentes individualmente mesmo quando o layout ancestral possui `instant = false`.
- A configuração apenas informa que esses segmentos podem bloquear e desativa os insights de validação; ela não altera o modelo de renderização, o acesso ou o comportamento dos gates.
- A decisão segue a referência local da versão instalada em `node_modules/next/dist/docs/.../route-segment-config/instant.md`.

### Arquivos afetados

- `app/oportunidades/[id]/page.tsx`
- `app/oportunidades/carteira/page.tsx`
- `app/oportunidades/compativeis/page.tsx`
- `app/oportunidades/notificacoes/page.tsx`
- `app/oportunidades/notificacoes/[id]/page.tsx`
- `app/oportunidades/salvos/page.tsx`
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md`

### Comportamento esperado

- A navegação para `/oportunidades/carteira` não gera mais o erro de segmento não renderizado da validação instantânea.
- As demais páginas protegidas não apresentam o mesmo aviso quando um gate substitui seu conteúdo.
- As regras de acesso e os redirecionamentos existentes permanecem inalterados.

### Validações executadas

- `npm.cmd exec eslint -- "app/oportunidades/[id]/page.tsx" app/oportunidades/carteira/page.tsx app/oportunidades/compativeis/page.tsx app/oportunidades/notificacoes/page.tsx "app/oportunidades/notificacoes/[id]/page.tsx" app/oportunidades/salvos/page.tsx` — concluído sem erros.
- `npm.cmd exec tsc -- --noEmit` — concluído sem erros.
- A validação visual no overlay do navegador não foi executada nesta alteração; a evidência disponível é a aplicação explícita do opt-out documentado pelo Next.js e as verificações estáticas acima.

### Limitações

- As páginas protegidas deixam de receber insights automáticos de navegação instantânea. Uma futura adoção desse recurso exigirá que os gates forneçam uma interface inicial renderizável ou que a validação seja estruturada em outro nível.

### Como demonstrar

1. Inicie o ambiente de desenvolvimento.
2. Acesse `/oportunidades/carteira` sem uma sessão que ultrapasse os gates de acesso.
3. Confirme que o gate esperado é exibido e que o overlay não reporta `instant-unrendered-segment` para a página da carteira.

## 2026-11-03 — Padronização de Oportunidades com shadcn e temas reutilizáveis

### Contexto

A área de Oportunidades já utilizava parte do design system, mas ainda mantinha controles HTML e cores utilitárias próprios em filtros, calendário, agenda, carteira e personalização. Essas exceções dificultavam a propagação consistente dos temas claro, escuro e das cores de destaque.

### Problema

- Botões interativos próprios não herdavam todas as variantes, foco, estados e ajustes de acessibilidade do componente shadcn `Button`.
- A listagem da carteira usava uma tabela HTML estilizada localmente em vez da família `Table` do design system.
- Eventos de calendário e fundos de sobreposição dependiam de cores fixas `red`, `sky` e `slate`, criando diferenças entre os temas.
- O seletor de temas era reutilizável em localização, mas suas opções ainda eram construídas com botões próprios.

### Solução

- Migrados os controles interativos restantes de Oportunidades para `Button` do shadcn.
- Migrada a listagem da carteira para `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead` e `TableCell`.
- Migradas as opções do seletor reutilizável de temas para `Button` do shadcn.
- Substituídas cores decorativas fixas por tokens semânticos de tema, incluindo `primary`, `destructive` e `foreground`.
- Preservadas cores explícitas somente nas amostras das paletas e no QR code, onde representam conteúdo visual ou são necessárias para contraste de leitura.

### Decisões técnicas

- Elementos sem interação, estrutura semântica e layout continuam usando HTML apropriado; shadcn foi aplicado às primitivas interativas e aos componentes cobertos pelo design system.
- `ThemeCustomizer` e `ThemeCustomizerDialog` permanecem em `components/`, sem dependência da feature de Oportunidades, permitindo uso posterior no Analítico.
- A persistência do tema continua centralizada em `ThemeProvider`, usando `theme`, `resolvedTheme`, `accent`, `setTheme` e `setAccent`.
- Regras de negócio, fixtures, matching, etapas de carteira e controles de acesso não foram alterados.

### Arquivos afetados

- `components/theme-customizer.tsx`
- `features/opportunities/components/calendar-day-sidebar.tsx`
- `features/opportunities/components/kanban-opportunity-preview.tsx`
- `features/opportunities/components/matching-filters.tsx`
- `features/opportunities/components/portfolio-views.tsx`
- `features/opportunities/saved-opportunities-workspace.tsx`
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md`

### Comportamento esperado

- Controles de Oportunidades mantêm aparência, foco e estados consistentes nos temas claro e escuro.
- A cor de destaque escolhida é refletida em filtros, eventos, seleções, tabelas e ações.
- Estados de prazo usam o token destrutivo do tema em vez de uma paleta vermelha fixa.
- O seletor de temas pode ser importado por qualquer módulo, inclusive pelo Analítico, sem depender de Oportunidades.

### Validações executadas

- `npm.cmd exec eslint -- components/theme-customizer.tsx features/opportunities` — concluído sem erros.
- `npm.cmd exec tsc -- --noEmit` — concluído sem erros.
- `npm.cmd exec vitest -- run features/opportunities` — 7 arquivos e 50 testes aprovados.
- `git diff --check` — concluído sem erros; foi emitido apenas o aviso existente de normalização LF/CRLF para `app/oportunidades/layout.tsx`.
- Busca estática por controles HTML interativos em `features/opportunities` e `components/theme-customizer.tsx` — nenhum `button`, `input`, `select`, `textarea` ou `table` próprio restante.

### Limitações

- Não foi executada inspeção visual automatizada em navegador nesta alteração.
- O calendário FullCalendar continua sendo uma integração de terceiro, mas seus controles fornecidos pela aplicação e seus tokens visuais seguem o design system.
- As amostras de aparência usam cores fixas intencionalmente para representar previamente os modos claro, escuro e automático.

### Como demonstrar

1. Acesse `/oportunidades` e abra **Temas** no menu do perfil.
2. Alterne entre Claro, Escuro e Automático e escolha diferentes cores de destaque.
3. Navegue por compatíveis, carteira, salvos, calendário e agenda e confirme a propagação dos tokens.
4. Abra filtros, popovers, itens de calendário e a tabela da carteira para conferir foco, hover e estados selecionados.

## 2026-11-03 — Ajuste da largura da busca e posição da busca por voz

### Contexto

Na página principal de Oportunidades, a busca ocupa a coluna central ao lado de um painel promocional lateral. A busca rápida por voz abre o `CommandDialog` compartilhado pela sidebar.

### Problema

- O painel lateral aparecia a partir do breakpoint `lg` e reservava entre 320 e 384 px, deixando a coluna de busca estreita em resoluções comuns de notebook.
- O diálogo da busca por voz herdava `top-1/3` do `CommandDialog`; combinado com a altura de até 36 rem, o painel ficava visualmente deslocado para baixo.
- A altura do campo de busca não estava explicitada no componente.

### Solução

- O painel promocional lateral agora aparece apenas em telas `2xl`, liberando a largura central em resoluções menores.
- O diálogo recebe posicionamento vertical centralizado enquanto a tela de escuta está aberta.
- O campo de busca declara altura de 40 px e largura total do espaço flexível disponível.

### Decisões técnicas

- A busca mantém `min-w-0 flex-1` para poder crescer e encolher de acordo com o espaço restante, com o avatar preservado.
- O breakpoint `2xl` mantém o painel promocional em telas grandes, onde há largura suficiente para as duas colunas.
- O alinhamento do diálogo é condicional ao estado de escuta, sem alterar a posição da paleta de comandos comum.

### Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx`
- `features/opportunities/components/opportunity-right-panel.tsx`
- `features/opportunities/components/opportunity-sidebar.tsx`
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md`

### Comportamento esperado

- Em resoluções abaixo de `2xl`, a busca usa a largura liberada pelo painel lateral oculto.
- Em telas `2xl`, a busca e o painel lateral aparecem lado a lado.
- Ao ativar o microfone, a janela de escuta fica centralizada verticalmente na tela.

### Validações executadas

- `git diff --check` — executado após as alterações; sem erros de whitespace.
- Não foi feita inspeção visual em navegador nesta correção.

### Limitações

- O painel promocional fica oculto abaixo de `2xl`; o conteúdo continua disponível nas telas maiores.
- A largura final do campo depende da largura do viewport e do estado recolhido/expandido da sidebar principal.

### Como demonstrar

1. Abra `/oportunidades` em uma janela abaixo de `1536px` e confirme que a busca ocupa a coluna central sem o painel lateral.
2. Redimensione para `2xl` e confirme que o painel reaparece ao lado da busca.
3. Use **Busca rápida** ou `Ctrl+K`, acione o microfone e confirme que o painel de escuta fica centralizado verticalmente.
# 3 de novembro de 2026 — Busca de oportunidades e transcrição por voz

## Contexto e problema

Na página de oportunidades, o campo de busca era apenas visual: não guardava o texto digitado nem filtrava os editais. A busca por voz existia em uma paleta separada, e a transcrição podia piscar ou perder palavras porque os resultados intermediários substituíam os definitivos. O campo também tinha pouca altura e não mostrava sugestões ligadas ao que a pessoa digitava.

## Solução e decisões técnicas

- A busca da página passou a ser controlada pelo estado de `OpportunitiesApp`; a lista de demonstração filtra título, descrição, órgão, município, modalidade, UF e CNAE, e mostra estado vazio quando não há correspondências.
- O campo passou a sugerir editais da fixture e destinos de navegação conhecidos, atualizar a lista enquanto a pessoa digita e aceitar seleção pelo teclado com Enter.
- O microfone agora fica junto ao campo e atualiza o texto com os resultados parciais, preservando os trechos finais reconhecidos. Erros de permissão, microfone ausente e indisponibilidade do navegador são apresentados junto à busca.
- A área de entrada foi ampliada e oferece ações visíveis para iniciar/parar voz, limpar e pesquisar. Os dados de editais continuam marcados como demonstração e vêm da fixture existente.

## Arquivos afetados

- `features/opportunities/components/opportunity-search.tsx` — busca acessível, sugestões e controle do microfone;
- `features/opportunities/app.tsx` — estado compartilhado, filtragem demonstrativa e estado vazio;
- `features/opportunities/use-speech-transcription.ts` — composição dos resultados intermediários e finais;
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md` — este registro.

## Comportamento esperado

Ao digitar ou falar, o campo e a lista de editais se atualizam imediatamente. Sugestões aparecem conforme o termo combina com um edital ou uma funcionalidade conhecida. A pessoa pode escolher uma sugestão, pressionar Enter ou clicar em Buscar editais. Sem correspondências, a interface explica que nenhum edital foi encontrado.

## Validações executadas e limitações

`npx.cmd tsc --noEmit` e ESLint direcionado aos arquivos da busca e reconhecimento de voz foram executados nesta alteração; ambos terminaram sem erros. Não foram executados testes de navegador, teste real de microfone, suíte de testes ou build. A busca usa somente dados demonstrativos presentes no cliente e não consulta o PNCP; a transcrição depende do suporte e da permissão oferecidos pelo navegador.

## Como demonstrar

Abrir `/oportunidades`, digitar um município, trecho do título ou CNAE e observar as sugestões e a lista mudarem sem reabrir a página. Escolher uma sugestão ou pressionar Enter. Em um navegador com Web Speech API, permitir o microfone, falar um desses termos e conferir que a transcrição aparece no próprio campo em tempo real; testar também a mensagem ao negar permissão.

## 3 de novembro de 2026 — Central de perguntas e ajuda na navegação

### Contexto e problema

A área autenticada de oportunidades não tinha um caminho próprio para dúvidas e orientações. As perguntas frequentes estavam disponíveis apenas na página pública, sem acesso direto pela sidebar.

### Solução e decisões técnicas

- Criada a página `/oportunidades/ajuda` com perguntas recolhíveis, agrupadas por conta, oportunidades e dados, além de pesquisa em tempo real.
- Adicionado o item “Perguntas e ajuda” à sidebar e à paleta de busca rápida, com indicação da rota atual.
- O link de contato aponta para a seção de contato já existente na página pública.

### Arquivos afetados

- `app/oportunidades/ajuda/page.tsx` — central pesquisável e responsiva;
- `features/opportunities/components/opportunity-sidebar.tsx` — item na navegação e na busca rápida;
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md` — este registro.

### Comportamento esperado

A pessoa usuária abre “Perguntas e ajuda” na sidebar (ou busca “ajuda” na paleta), pesquisa uma dúvida e expande a resposta. Se não houver correspondências, a central informa isso e oferece acesso ao contato.

### Validações e limitações

Validações de TypeScript, lint e navegador ainda não foram executadas para esta alteração. O conteúdo é orientativo e estático; o canal de contato leva à seção pública existente.

### Como demonstrar

Abrir `/oportunidades`, selecionar “Perguntas e ajuda” na sidebar, pesquisar “proposta” e expandir a resposta. Em seguida, abrir `Ctrl+K`, digitar “ajuda” e acessar o mesmo destino.

## 3 de novembro de 2026 — Opt-out de validação instantânea na central de ajuda

### Contexto e problema

O Next.js 16.4.3 sinalizou que o segmento `/oportunidades/ajuda` não pôde ser validado como navegação instantânea e removeu esse segmento da renderização de validação em desenvolvimento.

### Solução e decisões técnicas

A página exporta `instant = false`, seguindo o padrão já adotado pelas demais páginas protegidas de Oportunidades. A central pode continuar aguardando os gates de sessão e assinatura sem gerar o aviso de segmento não renderizado.

### Arquivos afetados

- `app/oportunidades/ajuda/page.tsx` — opt-out explícito da validação instantânea;
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md` — este registro.

### Comportamento esperado

A rota continua renderizando normalmente e deixa de ser avaliada como segmento de navegação instantânea, conforme o padrão das rotas irmãs.

### Validações executadas e limitações

A mudança foi comparada com a convenção local do Next.js 16 e com páginas vizinhas. TypeScript, lint e reprodução visual do aviso ainda não foram executados nesta correção.

### Como demonstrar

Abrir `/oportunidades/ajuda` em `next dev` e verificar que o aviso `instant-unrendered-segment` não aparece mais para essa rota.

## 3 de novembro de 2026 — Configuração instant em módulo servidor

A validação de build mostrou que o Next.js 16 não aceita `instant` exportado de um módulo com `'use client'`. A configuração foi mantida em `app/oportunidades/ajuda/page.tsx`, agora um Server Component, e a interface com busca foi movida para `app/oportunidades/ajuda/opportunity-help-center.tsx`, que é Client Component. Essa separação mantém a interatividade e permite ao compilador reconhecer o opt-out. TypeScript, ESLint e diff check foram executados após a correção. A rota deve ser reaberta em `next dev` para confirmar a remoção do aviso; não executei build nesta etapa.

## 3 de novembro de 2026 — Rolagem móvel e overlay da personalização de tema

### Contexto e problema

Em celulares, a lista de cores de destaque ultrapassava a área visível do diálogo e era difícil deslizar até as opções mais abaixo. O fundo atrás do diálogo também permanecia claro demais.

### Solução e decisões técnicas

O diálogo agora limita sua altura à viewport móvel, permite rolagem vertical com gesto de toque e contenção do overscroll. As cores ficam em duas colunas em telas pequenas para reduzir o percurso. O overlay móvel usa escurecimento mais forte; em telas maiores, mantém o tratamento anterior.

### Arquivos afetados

- `components/theme-customizer.tsx` — rolagem no celular, grade de cores responsiva e overlay mais escuro;
- `docs/branch-updates/CU-86e3y9qac_Frontend-Melhorar-experiencia-de-uso-da-area-de-Fornecedores.md` — este registro.

### Comportamento esperado

Em celular, a pessoa consegue deslizar dentro do diálogo para ver e selecionar todas as cores, enquanto o conteúdo da página atrás permanece escurecido. Em telas maiores, o diálogo mantém sua largura e overlay atuais.

### Validações executadas e limitações

TypeScript, lint e verificação visual em dispositivo móvel não foram executados nesta alteração.

### Como demonstrar

Abrir Personalizar em um viewport móvel, deslizar até a última opção de cor, selecioná-la e conferir o escurecimento do fundo. Repetir em uma viewport desktop para verificar a adaptação responsiva.
