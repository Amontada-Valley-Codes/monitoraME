# Atualizações da branch `style-lead`

## 30 de outubro de 2026 — Atualização da CLI shadcn

### Contexto e problema

A branch usava `shadcn` na faixa `^4.21.0`, enquanto a implementação precisava da versão `4.23.0` da CLI.

### Solução e decisões técnicas

A dependência foi fixada em `4.23.0` para que instalações futuras mantenham essa versão específica. O projeto já tinha configuração shadcn em `components.json`; por isso, a atualização não precisou inicializar novamente a biblioteca nem alterar componentes.

### Arquivos afetados

- `package.json` — fixa a dependência `shadcn` em `4.23.0`;
- `package-lock.json` — registra a resolução de dependências correspondente;
- `docs/branch-updates/style-lead.md` — registra esta alteração.

### Comportamento esperado

O comando `npx shadcn <subcomando>` utiliza a CLI `4.23.0` instalada no projeto. Executar apenas `npx shadcn@4.23.0` mostra a ajuda da CLI; para adicionar um componente, use, por exemplo, `npx shadcn add button`.

### Validações e limitações

`npm.cmd ls shadcn --depth=0` confirmou `shadcn@4.23.0` instalado. `git diff --check` passou. A instalação reportou 15 vulnerabilidades no conjunto de dependências (3 baixas, 5 moderadas, 4 altas e 3 críticas); não foi executado `npm audit` para identificar os pacotes envolvidos e nenhuma correção automática foi aplicada. Não foram executados testes ou build, pois a mudança atualiza somente uma ferramenta de desenvolvimento.

### Como demonstrar

Execute `npx shadcn --version` para conferir a versão e `npx shadcn add button` para adicionar um componente, se necessário.

## 30 de outubro de 2026 — Restauração da composição do Button com `asChild`

### Contexto e problema

O `Button` do projeto usa o primitivo Base UI, mas a landing e o header o utilizam com `asChild`, padrão de composição do Radix. Uma atualização parcial do componente durante a tentativa de adicionar itens do registro substituiu o wrapper existente e passou a encaminhar `asChild` ao elemento DOM, causando o aviso do React. A mesma tentativa também atualizou `sonner.tsx` e `switch.tsx` antes de parar na confirmação de sobrescrita de `button.tsx`.

### Solução e decisões técnicas

O wrapper anterior foi restaurado: ele consome `asChild` e usa `Slot.Root` do pacote `radix-ui` para combinar atributos e classes com o elemento filho. Sem `asChild`, continua renderizando o primitivo Base UI normalmente. Os wrappers anteriores de Sonner e Switch também foram restaurados, pois a instalação desses componentes foi interrompida e as alterações parciais não eram intencionais.

### Arquivos afetados

- `components/ui/button.tsx` — restaura a composição via `Slot.Root`, que consome `asChild` sem encaminhá-lo ao DOM;
- `components/ui/sonner.tsx` e `components/ui/switch.tsx` — restauram as implementações existentes antes da instalação parcial;
- `docs/branch-updates/style-lead.md` — registra esta correção.

### Comportamento esperado

Os usos `<Button asChild><Link ... /></Button>` compõem o estilo e os atributos no elemento filho, sem emitir o aviso React sobre `asChild`. Os botões comuns continuam usando Base UI.

### Validações e limitações

`npx.cmd eslint components/ui/button.tsx` e `npx.cmd tsc --noEmit` passaram. Não foram executados testes automatizados ou build. A confirmação visual e a ausência do aviso em navegador ainda dependem de reproduzir a landing.

### Como demonstrar

Abrir `/` em desenvolvimento e conferir que os links “Entrar”, “Criar conta” e o CTA da análise continuam navegando e exibindo o estilo de botão. Conferir no console que o aviso de `asChild` não aparece. Os botões de ação do diálogo também mantêm seu comportamento.

## 30 de outubro de 2026 — Seletor de telefone nos formulários de LEAD

### Contexto e problema

Os formulários de LEAD coletavam telefone com um campo textual mascarado, sem seletor de país. O projeto recebeu um componente de telefone internacional e precisava exibi-lo dentro de um card nos formulários ativos sem perder a opção anterior.

### Solução e decisões técnicas

Foi criado um card reutilizável que associa o componente `PhoneInput` ao React Hook Form, inicia com Brasil selecionado, valida DDD e número brasileiro e permite alternar para o campo anterior. Ele foi colocado no modal de acesso gratuito, no gate público de análise municipal e no formulário legado de início de onboarding.

O contrato existente foi preservado: os três fluxos continuam enviando `name`, `email` e `phone` ao endpoint de onboarding. O telefone internacional em formato E.164 é normalizado para os dígitos brasileiros que o backend espera; o backend continua responsável por validar o Value Object de telefone.

### Arquivos afetados

- `shared/auth/lead-phone-input-card.tsx` — card compartilhado, controle do telefone e alternância para o campo legado;
- `shared/auth/lead-cta-modal.tsx` e `shared/auth/municipality-lead-gate.tsx` — conectam o novo card aos formulários públicos de LEAD;
- `features/auth/components/onboarding-form.tsx` — usa o mesmo card na rota legada de onboarding e normaliza o valor enviado;
- `docs/branch-updates/style-lead.md` — registra esta implementação.

O card consome `components/phone-input.tsx` e os componentes shadcn já presentes no workspace; esses arquivos não foram alterados nesta etapa.

### Comportamento esperado

Os formulários de LEAD mostram o novo seletor dentro de um card, com Brasil como país inicial. A pessoa pode alternar para o campo anterior dentro do mesmo card. Ao enviar, os três fluxos mantêm o endpoint e o payload aceitos pelo backend, com o telefone normalizado para dez ou onze dígitos.

### Validações e limitações

ESLint direcionado aos componentes alterados passou. `npx.cmd tsc --noEmit` foi executado, mas o projeto ainda apresenta erros em outros componentes shadcn modificados (incluindo incompatibilidades `asChild`, `PopoverAnchor`, `onOpenAutoFocus` e propriedades de Command); nenhum erro foi apontado no novo card ou em `onboarding-form.tsx`. Não foram executados testes automatizados, build ou validação visual em navegador. O contrato foi conferido no BFF `/api/auth/onboarding` e no controller/backend `POST /accounts/onboarding`; a integração ao serviço remoto não foi exercitada nesta validação.

### Como demonstrar

Abrir o CTA de acesso gratuito, o gate anônimo de análise municipal ou `/register/onboarding`. Conferir o seletor com Brasil selecionado, digitar um número, alternar para o campo anterior e voltar ao seletor. Enviar um telefone válido e observar que o fluxo existente continua solicitando o link de acesso sem alterar o endpoint de onboarding.

## 30 de outubro de 2026 — Card reutilizável de LEAD separado do formulário anterior

### Contexto e problema

O primeiro ajuste colocou somente o campo telefônico dentro do formulário de LEAD existente. A referência enviada mostra uma unidade completa de captura, com nome, telefone, e-mail e botão, dentro de um card próprio. O campo de consentimento para novidades da imagem não é aceito nem persistido pelo contrato atual do backend.

### Solução e decisões técnicas

Foi criado `LeadCaptureFormCard`, um componente reutilizável composto pelos componentes shadcn já adotados no projeto: Card, Field, Input, Button e o seletor telefônico fornecido. O card separado segue a hierarquia da referência, usa fundo escuro isolado, nome em largura total, telefone e e-mail em duas colunas responsivas e botão de envio. O consentimento de marketing foi omitido conforme orientação do produto.

O novo card passou a ser a interface exibida no modal de acesso, no gate municipal e no formulário legado de onboarding. `LeadPhoneInputCard` e o input telefônico anterior permanecem no código, mas deixaram de ser renderizados. O envio continua usando `POST /api/auth/onboarding` e `POST /accounts/onboarding`; o telefone E.164 é normalizado para os dígitos brasileiros esperados pelo backend.

### Arquivos afetados

- `shared/auth/lead-capture-form-card.tsx` — define o card LEAD completo, reutilizável e responsivo;
- `shared/auth/lead-cta-modal.tsx` — exibe o card dentro do diálogo e mantém o estado de envio e sucesso;
- `shared/auth/municipality-lead-gate.tsx` — exibe o mesmo card no fluxo municipal e mantém o recorte selecionado;
- `features/auth/components/onboarding-form.tsx` — usa o card e envia o telefone no formato aceito pela API;
- `components/phone-input.tsx` — aplica o tema escuro ao seletor de países exibido em portal;
- `docs/branch-updates/style-lead.md` — registra a decisão e o resultado.

### Comportamento esperado

Os três fluxos exibem um card escuro independente, inspirado na referência, com nome, telefone internacional inicializado em Brasil, e-mail e ação para receber o link. O componente e o input anteriores continuam disponíveis no código sem aparecer na tela. Nenhuma preferência de novidades é coletada sem suporte de persistência no backend.

### Validações e limitações

ESLint direcionado aos formulários e componentes alterados passou. O detector `impeccable detect --json` retornou `[]`. `npx.cmd tsc --noEmit` continua falhando em incompatibilidades dos wrappers shadcn presentes no workspace (`asChild`, `PopoverAnchor`, eventos de foco do Dialog/Popover e props do Command); nenhum erro foi reportado em `LeadCaptureFormCard`. Não foram executados testes, build ou inspeção visual em navegador. O envio ao backend foi verificado pelo contrato e pelo BFF, mas não foi exercitado contra um serviço em execução.

### Como demonstrar

Abrir o CTA de acesso gratuito, a tela de gate municipal sem autenticação ou `/register/onboarding`. Conferir o card independente, preencher nome, telefone e e-mail, abrir o seletor de país e enviar um número brasileiro válido. Confirmar o estado de link enviado. O componente anterior permanece no código, mas não aparece nesses fluxos.

## 30 de outubro de 2026 — Correção ESLint no seletor de país do telefone

### Contexto e problema

O ESLint apontou `@typescript-eslint/no-unused-expressions` em `components/phone-input.tsx`. O callback `onOpenChange` usava uma expressão booleana (`open && setSearchValue("")`) apenas para executar uma atualização de estado quando o popover abria.

### Solução e decisões técnicas

A expressão foi substituída por `if (open) setSearchValue("")`. O campo continua limpando a busca ao abrir o seletor de país; quando fecha, não altera a busca.

### Arquivos afetados

- `components/phone-input.tsx` — usa uma condição explícita para limpar a busca;
- `docs/branch-updates/style-lead.md` — registra esta correção.

### Comportamento esperado

Ao abrir o seletor de país, a busca anterior é limpa. Fechar o seletor não executa essa limpeza. O ESLint deixa de sinalizar a expressão não utilizada.

### Validações e limitações

`npx.cmd eslint components/phone-input.tsx` e `git diff --check` passaram. Não foram executados testes automatizados ou build.

### Como demonstrar

Executar o ESLint em `components/phone-input.tsx`. Abrir o campo de telefone, pesquisar um país, fechar e abrir novamente o seletor: a busca deve começar vazia.

## 30 de outubro de 2026 — Modal de LEAD sem card externo

### Contexto e problema

Na captura do modal, o card reutilizável novo aparecia dentro de uma segunda superfície clara do diálogo. Isso fazia o formulário parecer envolvido pelo card antigo, contrariando a decisão de mostrar apenas o card atual.

### Solução e decisões técnicas

O estado do formulário agora deixa o fundo, borda, sombra e espaçamento do contêiner do Dialog transparentes, sem a faixa decorativa do card anterior. O Dialog continua ativo para foco e fechamento acessível, e o estado de sucesso mantém sua apresentação existente. O único card visível durante o preenchimento é `LeadCaptureFormCard`.

### Arquivos afetados

- `shared/auth/lead-cta-modal.tsx` — remove a superfície externa do estado de formulário;
- `docs/branch-updates/style-lead.md` — registra a correção visual.

### Comportamento esperado

Ao abrir o CTA, o card de LEAD aparece diretamente sobre o fundo escurecido da página, sem moldura clara, faixa superior ou espaçamento que simule um card exterior. O botão de fechar continua disponível no diálogo. O estado após o envio permanece igual.

### Validações e limitações

Foi feita inspeção estática do JSX e `git diff --check`. Não foram executados testes, build ou inspeção visual no navegador.

### Como demonstrar

Abrir o CTA do panorama municipal e conferir que somente o card escuro do formulário está visível; enviar dados válidos para conferir que a tela de confirmação continua funcionando.

## 30 de outubro de 2026 — Card de LEAD acompanha o tema ativo

### Contexto e problema

O card novo foi estilizado com a classe `dark` e cores neutras fixas, então continuava escuro mesmo quando o tema claro estava selecionado no `theme-toggle`.

### Solução e decisões técnicas

O card, os campos e o botão agora usam tokens semânticos do tema (`bg-card`, `bg-background`, `text-foreground`, `border-input` e variantes padrão do botão). Removi a classe `dark` local do card, do diálogo do formulário e do popover do seletor telefônico. O tema global, aplicado em `document.documentElement` pelo `ThemeProvider`, passa a definir as cores nos três lugares.

### Arquivos afetados

- `shared/auth/lead-capture-form-card.tsx` — substitui cores fixas por tokens do tema;
- `shared/auth/lead-cta-modal.tsx` — deixa de forçar tema escuro no estado de formulário;
- `components/phone-input.tsx` — popover de países herda o tema global;
- `docs/branch-updates/style-lead.md` — registra o comportamento esperado.

### Comportamento esperado

O formulário, os campos, o seletor de país e o botão acompanham a seleção clara ou escura do `theme-toggle`, inclusive no portal do seletor de países.

### Validações e limitações

Inspeção estática das classes e `git diff --check`. Não foram executados testes, build ou validação visual no navegador.

### Como demonstrar

Abrir o modal de LEAD, alternar o `theme-toggle` entre claro e escuro e conferir a superfície do card, os campos, o texto, o botão e o popover de países em cada tema.

## 30 de outubro de 2026 — Ritmo vertical do formulário de LEAD

### Contexto e problema

A referência do modal mostrava título, descrição, campos e ação muito próximos verticalmente, sobretudo entre a descrição e o primeiro campo e entre a linha de telefone/e-mail e o botão.

### Solução e decisões técnicas

Aumentei o espaçamento interno do card e separei com mais clareza cabeçalho e formulário. O título e a descrição agora têm um intervalo ligeiramente maior; o formulário começa com espaço próprio; os grupos de campos usam um passo de 24 px; e a área de ação ganhou respiro antes do botão e entre botão e texto auxiliar. Em telas pequenas, os campos e a ação continuam empilhados e o diálogo mantém rolagem vertical quando necessário.

### Arquivos afetados

- `shared/auth/lead-capture-form-card.tsx` — ajusta paddings e gaps do cabeçalho, campos e ação;
- `docs/branch-updates/style-lead.md` — registra o ajuste.

### Comportamento esperado

A leitura percorre título e descrição, depois os campos e por fim a ação, com intervalos verticais mais claros sem mudar ordem, conteúdo ou funcionamento do formulário.

### Validações e limitações

Inspeção estática do layout responsivo e `git diff --check`. O lançador do detector Impeccable não está disponível nos caminhos da skill nem do projeto. Não foram executados testes, build ou inspeção visual no navegador.

### Como demonstrar

Abrir o modal de LEAD em desktop e em uma janela estreita. Conferir o espaço entre descrição e nome, entre as linhas de campos e antes do botão; em tela estreita, confirmar que o diálogo rola sem cortar a ação.

## 30 de outubro de 2026 — Ações compactas e contexto nos gráficos analíticos

### Contexto e problema

Os cabeçalhos de gráficos em `/analitico` misturavam nomes de ações por extenso, botões de visualização e descrição do gráfico, reduzindo o espaço disponível para o próprio título e o conteúdo. Também faltava um ponto de consulta consistente para explicar o contexto do gráfico.

### Solução e decisões técnicas

O painel compartilhado de gráficos mantém a descrição sempre visível e adiciona um ícone de informação com tooltip contendo título e descrição. Exportação de gráfico, alternância entre visões de porte/região e controles de gráfico/tabela ficam em um grupo compacto de ícones. Cada ação conserva nome acessível e apresenta tooltip no hover ou foco; a alternância exibe o nome da próxima visão no tooltip.

### Arquivos afetados

- `shared/components/chart-panel.tsx` — alinha controles e adiciona tooltip informativo por gráfico;
- `shared/components/copy-chart-button.tsx` — reduz exportação a ícone com tooltip;
- `features/analytics/components/chart-switch-button.tsx` — reduz a troca de visualização a ícone com tooltip;
- `docs/branch-updates/style-lead.md` — registra a alteração.

### Comportamento esperado

Nos gráficos compartilhados do módulo analítico, o título e a descrição seguem visíveis. O ícone de informação explica o gráfico; exportação, alternância de porte/região e visualização gráfica/tabela usam controles compactos que permanecem compreensíveis por tooltip, foco do teclado e rótulos acessíveis.

### Validações e limitações

ESLint direcionado e `npx.cmd tsc --noEmit` passaram. `git diff --check` também passou. A captura do navegador foi tentada em desktop e a execução headless do Edge encerrou com falha fatal do processo de GPU; por isso não foi possível registrar nem inspecionar capturas desktop/mobile neste ambiente. Não foram executados testes automatizados ou build.

### Como demonstrar

Abrir `/analitico`, `/analitico/territorio` e as páginas analíticas com gráficos. Passar o ponteiro e navegar com Tab pelos ícones de informação, exportação, alternância e tabela; confirmar que o texto descritivo continua visível sem interação.

## 30 de outubro de 2026 — Contexto detalhado por gráfico

### Contexto e problema

O ícone de informação de cada painel repetia apenas o título e a descrição curta. Isso não explicava quais séries, categorias, períodos ou recortes eram comparados em cada visualização.

### Solução e decisões técnicas

`ChartPanel` agora aceita uma explicação contextual própria, maior que a descrição visível. Foram adicionadas explicações específicas para evolução mensal, elementos de despesa, distribuição por porte e origem, distribuição territorial por município/UF, fornecedor individual e comparação entre recortes. O gráfico de roscas comparativas ganhou o mesmo ícone e texto contextual. A descrição curta continua aparente no painel, enquanto o tooltip detalha medidas, agrupamentos, período/filtros e interpretação das categorias sem recalcular ou modificar os dados.

### Arquivos afetados

- `shared/components/chart-panel.tsx` — aceita conteúdo detalhado e compartilha o tooltip informativo;
- `features/analytics/components/overview-sections.tsx` — explica os gráficos da visão geral;
- `features/analytics/pages/municipality-detail.tsx` — explica evolução, portes/origem e elementos de despesa municipais;
- `features/analytics/pages/territory.tsx` — explica distribuição por origem e UF do fornecedor;
- `features/analytics/comparison/results.tsx` — detalha roscas e gráficos comparativos;
- `features/analytics/pages/supplier-detail.tsx` — detalha a evolução mensal de despesas do estabelecimento;
- `docs/branch-updates/style-lead.md` — registra o contexto e a decisão.

### Comportamento esperado

Ao focar ou passar o ponteiro pelo ícone de informação, a pessoa encontra uma explicação específica do gráfico ativo. Ao trocar entre porte/origem ou entre município/UF, a explicação muda junto com o gráfico. A descrição curta continua visível fora do tooltip.

### Validações e limitações

ESLint direcionado e `npx.cmd tsc --noEmit` foram executados; `git diff --check` também foi executado. A inspeção visual do tooltip permanece limitada pela falha do Edge headless já registrada. Não foram executados testes automatizados ou build.

### Como demonstrar

Abrir os gráficos de `/analitico`, `/analitico/municipios`, `/analitico/territorio` e `/analitico/comparar`. Focar o ícone de informação e conferir que o texto descreve séries, categorias e leitura do gráfico ativo; alternar a visualização e repetir a conferência.

## 30 de outubro de 2026 — Tooltips de informação mais breves

### Contexto e problema

As explicações dos gráficos ficaram longas e difíceis de ler rapidamente, especialmente para pessoas que preferem instruções diretas.

### Solução e decisões técnicas

Resumi os textos para uma ou duas frases simples, destacando o que o gráfico compara ou distribui e a unidade/período quando necessário. Mantive distinções essenciais, como valores mensais sem acumulação e o significado das duas visões comparadas.

### Arquivos afetados

- `features/analytics/components/overview-sections.tsx` — resumiu explicações da visão geral;
- `features/analytics/pages/municipality-detail.tsx` — resumiu os textos municipais;
- `features/analytics/pages/territory.tsx` — resumiu origem territorial e UF;
- `features/analytics/pages/supplier-detail.tsx` — resumiu a evolução de despesas por fornecedor;
- `features/analytics/comparison/results.tsx` — resumiu os gráficos comparativos;
- `docs/branch-updates/style-lead.md` — registra o ajuste de linguagem.

### Comportamento esperado

Os tooltips explicam o gráfico em linguagem direta e breve, sem parágrafos extensos ou detalhes que dificultem a compreensão.

### Validações e limitações

ESLint direcionado, `npx.cmd tsc --noEmit` e `git diff --check` passaram. A verificação visual do tooltip no navegador continua limitada pela falha do Edge headless registrada nesta documentação. Não foram executados testes automatizados ou build.

### Como demonstrar

Abrir os gráficos de `/analitico`, `/analitico/municipios`, `/analitico/territorio` e `/analitico/comparar`; focar o ícone de informação e conferir que a explicação pode ser lida rapidamente.

## 30 de outubro de 2026 — Tooltips de ações descrevem somente a ação

### Contexto e problema

Os tooltips de exportação e alternância repetiam o título do gráfico ou o destino da próxima visualização, tornando o texto mais longo do que o necessário para identificar a ação.

### Solução e decisões técnicas

O tooltip da exportação agora mostra apenas “Exportar gráfico”; o da troca de gráfico mostra apenas “Alternar visualização”. Os nomes acessíveis dos controles continuam específicos para cada gráfico e próxima visão. A descrição/contexto do gráfico permanece somente no tooltip próprio do ícone de informação e no texto visível.

### Arquivos afetados

- `shared/components/copy-chart-button.tsx` — encurta o tooltip de exportação;
- `features/analytics/components/chart-switch-button.tsx` — encurta o tooltip de alternância;
- `docs/branch-updates/style-lead.md` — registra o padrão de texto das ações.

### Comportamento esperado

Tooltips de ação identificam apenas o que a ação faz, sem acrescentar o objeto afetado. O tooltip de informação continua oferecendo contexto sobre o gráfico.

### Validações e limitações

ESLint direcionado aos dois componentes e `git diff --check` passaram. Não foi possível inspecionar os tooltips no navegador neste ambiente por falha do Edge headless registrada acima.

### Como demonstrar

Em um painel de gráfico, focar ou passar o ponteiro sobre exportar e alternar; conferir os textos curtos. Passar sobre o ícone de informação; conferir que o tooltip contextual permanece.

## 30 de outubro de 2026 — Compatibilidade de componentes shadcn com Base UI

### Contexto e problema

A checagem TypeScript do CI falhou porque vários pontos do projeto ainda usam a composição `asChild` e propriedades de foco do padrão Radix, enquanto os wrappers de Popover e Dialog agora usam primitivas Base UI. O log também identificou propriedades de estilo ausentes no `CommandDialog` e uma âncora de popover que não existe na API atual.

### Solução e decisões técnicas

Os wrappers de Popover e Dialog agora aceitam `asChild` como compatibilidade e convertem o elemento filho para a prop `render` do Base UI. `PopoverContent` expõe a âncora suportada pelo posicionador. O QR Code usa o elemento de ações como âncora e as props de foco `initialFocus`/`finalFocus`. O modal de LEAD usa `initialFocus`. `CommandDialog` aplica classes de overlay e do root de Command, além de envolver os filhos no contexto Command.

### Arquivos afetados

- `components/ui/popover.tsx` — compatibiliza triggers e oferece âncora do Base UI;
- `components/ui/dialog.tsx` — compatibiliza trigger e recebe classe do overlay;
- `components/ui/command.tsx` — tipa e aplica classes de CommandDialog;
- `features/opportunities/components/official-link-qr.tsx` — usa âncora e foco da API Base UI;
- `shared/auth/lead-cta-modal.tsx` — usa prop de foco da API Base UI;
- `docs/branch-updates/style-lead.md` — registra o diagnóstico e a solução.

### Comportamento esperado

Os usos existentes de `asChild` em Popover e Dialog continuam compondo o trigger sem repassar a prop ao DOM. O QR Code posiciona seu popover ao lado do grupo de ações sem roubar foco, e a paleta de comandos conserva suas classes personalizadas.

### Validações e limitações

`npx.cmd tsc --noEmit` passou localmente após as mudanças. O ESLint direcionado aos wrappers e consumidores alterados e `git diff --check` também passaram. Testes automatizados, build e validação visual não foram executados nesta etapa.

### Como demonstrar

Executar `npx tsc --noEmit`, abrir triggers Popover/Dialog que usam `asChild`, abrir o QR Code de um edital e abrir a paleta de comandos com e sem a busca por voz.
