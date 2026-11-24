# Atualizações da branch fix-opportunities

## 2026-11-23 — Sidebar e editais compatíveis

**Contexto:** A área empresarial `/oportunidades/compativeis` usa recomendações paginadas do Backend e a sidebar própria de oportunidades. O componente de salvar já atende outras listagens e os detalhes.

**Problema:** A sidebar mostrava Agenda; os cards de recomendações não ofereciam salvamento nem acesso direto ao detalhe interno, e o carregamento inicial não tinha skeleton.

**Solução:** Agenda foi removida apenas da lista de itens da sidebar. Os cards passaram a exibir metadados opcionais do snapshot (órgão, modalidade, valor, prazo e localização), destaque para prazo nas próximas 72 horas, ação compartilhada de salvar e botão Abrir detalhes. O estado inicial usa skeleton e a lista vazia oferece nova consulta. O botão de salvar atualiza o cache de IDs imediatamente, restaura o valor anterior quando a operação falha e atualiza as consultas após a resposta.

**Decisões técnicas:** A navegação interna usa o identificador externo do edital na rota `/oportunidades/edital/[...externalId]`, já usada pela listagem pública. O salvamento usa o `procurement_id` do Backend. O serviço existente faz POST em `/api/opportunities/pncp/{identificador}/save` sem corpo; a remoção usa DELETE em `/api/opportunities/opportunities/{procurementId}/save`. A consulta de salvos é `GET /api/opportunities/opportunities/saved?status=ACTIVE`. Nenhum contrato novo foi criado. A rota e a visualização de Agenda permanecem disponíveis; a busca rápida também mantém seu atalho.

**Arquivos afetados:** `features/opportunities/components/opportunity-sidebar.tsx`, `features/opportunities/components/save-opportunity-button.tsx`, `features/opportunities/matching-page.tsx`, `features/opportunities/opportunities-api.ts` e este documento.

**Comportamento esperado:** A sidebar de oportunidades mostra Calendário e Kanban sem Agenda. Cada recomendação permite abrir o detalhe interno e salvar ou remover da carteira, com ícone, feedback e estado sincronizado com a tela de detalhes. Os metadados só aparecem quando o Backend os envia.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint dos arquivos alterados, `npm.cmd run lint`, `npm.cmd run build` e `git diff --check` passaram. O lint completo registrou três warnings preexistentes fora dos arquivos alterados (`components/charts/y-axis.tsx` e `features/opportunities/portfolio-page.tsx`). A navegação e o salvamento com Backend autenticado não foram testados ao vivo.

**Limitações e demonstração:** O snapshot de recomendações pode omitir os metadados opcionais. Para demonstrar, entrar com uma empresa autorizada, abrir `/oportunidades/compativeis`, salvar um item e abrir seu detalhe. Verificar também o estado vazio e a navegação para a próxima página com uma conta adequada.


## 2026-11-23 — Ações do card compatível

**Contexto:** Após a atualização visual de `/oportunidades/compativeis`, cada recomendação passou a mostrar três ações.

**Problema:** O botão de salvar no card não atende à navegação desejada para essa lista.

**Solução:** Removido o botão de salvar dos cards. Permanecem “Abrir detalhes” e o link para a publicação oficial no PNCP. A alteração anterior no componente compartilhado de salvamento foi revertida, pois não é mais necessária para esta lista.

**Decisões técnicas:** O salvamento nas demais telas e seus contratos de API permanecem como estavam antes da atualização desta branch. A lista continua usando o mesmo contrato de recomendações e a mesma paginação.

**Arquivos afetados:** `features/opportunities/matching-page.tsx`, `features/opportunities/components/save-opportunity-button.tsx` e este registro.

**Comportamento esperado:** Cada edital compatível oferece apenas o acesso ao detalhe interno e à publicação oficial; o detalhe continua com sua ação de salvar já existente.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint do componente alterado e `git diff --check` passaram. O build havia passado antes desta remoção pontual; não foi repetido após ela.

**Limitações e demonstração:** Abrir `/oportunidades/compativeis` com uma conta que tenha recomendações e conferir as duas ações do card. A verificação visual autenticada depende de um Backend disponível.


## 2026-11-23 — Valores sigilosos em editais e itens

**Contexto:** A listagem pública de editais, a lista de recomendações compatíveis e a tabela de itens do detalhe mostram valores estimados publicados pelo PNCP ou incluídos no snapshot da recomendação.

**Problema:** Valor `0` aparecia como moeda ou “Não informado”, e `null` aparecia como “Não informado” ou ocultava o campo. Para o usuário, esses casos devem aparecer como “Sigiloso”.

**Solução:** Um formatador de valores estimados apresenta “Sigiloso” para `0` e `null`; valores positivos ou negativos finitos continuam em reais e textos inválidos continuam como “Não informado”. A mesma apresentação é usada nos cards da lista pública, nos cards compatíveis e nas colunas e no painel de detalhes dos itens.

**Decisões técnicas:** A mudança é somente de apresentação; nenhum valor de API, filtro ou cálculo é modificado. O campo do card compatível permanece visível mesmo quando o snapshot omite o valor, exibindo “Sigiloso”.

**Arquivos afetados:** `features/editais/format-estimated-value.ts`, `features/editais/format-estimated-value.test.ts`, `features/editais/edital-card.tsx`, `features/editais/edital-detalhe.tsx`, `features/opportunities/matching-page.tsx` e este registro.

**Comportamento esperado:** Editais e itens com valor estimado nulo ou zero exibem “Sigiloso”; valores publicados maiores que zero continuam formatados em reais.

**Validações executadas:** dois testes de formatação, lint dos cinco arquivos envolvidos, `node node_modules/typescript/bin/tsc --noEmit`, `npm.cmd run build` e `git diff --check` passaram. Não houve verificação visual autenticada com dados reais.

**Limitações e demonstração:** Conferir um edital da listagem pública com valor zero, uma recomendação com valor nulo e itens com valores nulos ou zero no detalhe. A confirmação visual com dados reais depende de resposta correspondente da API.


## 2026-11-23 — Valor nulo na listagem de editais

**Contexto:** A apresentação anterior mostrava “Sigiloso” para `null` e `0` em editais e itens.

**Problema:** Na listagem de editais, valor estimado `null` significa que o valor não foi informado e precisa de rótulo distinto de valor zero.

**Solução:** Os cards da listagem pública e de editais compatíveis agora mostram “Não informado” para `null` ou campo ausente. Valor `0` continua como “Sigiloso”. A tabela e o painel de itens preservam a regra anterior.

**Decisões técnicas:** O formatador recebe um rótulo específico para valores nulos nos cards de edital. Não altera valores, filtros ou respostas da API.

**Arquivos afetados:** `features/editais/format-estimated-value.ts`, `features/editais/format-estimated-value.test.ts`, `features/editais/edital-card.tsx`, `features/opportunities/matching-page.tsx` e este registro.

**Comportamento esperado:** Editais sem valor estimado exibem “Não informado”; editais com valor zero exibem “Sigiloso”.

**Validações executadas:** três testes de formatação, lint dos quatro arquivos alterados, `node node_modules/typescript/bin/tsc --noEmit` e `git diff --check` passaram. O build não foi repetido após este ajuste de rótulo.

**Limitações e demonstração:** Abrir ambas as listagens com editais de valor nulo e zero. A confirmação visual depende de registros com esses casos.


## 2026-11-23 — Resumo de acesso na sidebar para assinantes

**Contexto:** A sidebar de `/oportunidades` exibe um cartão “Acesso a oportunidades” com plano, status e permissões da empresa.

**Problema:** O cartão continua ocupando espaço para quem já tem plano pago ativo.

**Solução:** O cartão deixa de ser renderizado quando o acesso autenticado retorna plano `INDIVIDUAL` ou `TEAMS` e assinatura `ACTIVE`. Os estados de visitante, carregamento, falha de consulta e assinatura não ativa continuam com o feedback existente.

**Decisões técnicas:** A condição usa o DTO já obtido de `/api/opportunities/access`; não infere pagamento por botão, rota ou dado local e não modifica as regras de autorização. O estado de feature Oportunidades permanece tratado pelo fluxo de acesso existente.

**Arquivos afetados:** `features/opportunities/components/opportunity-access-summary.tsx`, `features/opportunities/access-policy.ts`, `features/opportunities/access-policy.test.ts` e este registro.

**Comportamento esperado:** Um assinante ativo não vê o cartão na sidebar expandida ou recolhida. Um usuário sem plano ativo ainda vê as orientações e estados de erro existentes.

**Validações executadas:** seis testes de política de acesso, lint dos três arquivos envolvidos, `node node_modules/typescript/bin/tsc --noEmit`, `npm.cmd run build` e `git diff --check` passaram. A verificação visual com sessões pagas e gratuitas não foi realizada.

**Limitações e demonstração:** Abrir `/oportunidades` com conta de plano ativo e depois com conta sem assinatura ativa; a verificação visual depende de sessões autenticadas desses dois estados.


## 2026-11-23 — Calendário sem fundo azul e com área responsiva

**Contexto:** A visualização `/oportunidades/salvos?visualizacao=calendar` usava o fundo azul padrão de `OpportunityPage` e um card com margem externa. O FullCalendar também tinha largura mínima de 44rem e altura automática forçada por CSS.

**Problema:** O fundo azul formava uma moldura ao redor do calendário; a grade não aproveitava toda a largura disponível e podia exigir rolagem em telas menores.

**Solução:** A página do calendário usa `bg-background`, sem a moldura e sem borda externa no card. O calendário passa a preencher a altura disponível no contêiner. A grade não impõe largura mínima e as células têm altura mínima menor em telas pequenas, preservando a rolagem vertical quando necessária.

**Decisões técnicas:** As classes são aplicadas somente à visualização calendar, preservando agenda e Kanban. A seleção automática de semana em telas pequenas, filtros, eventos, navegação e painel do dia continuam com o comportamento existente. Não foram adicionadas dependências.

**Arquivos afetados:** `app/oportunidades/salvos/page.tsx`, `features/opportunities/saved-opportunities-workspace.tsx`, `app/globals.css` e este registro.

**Comportamento esperado:** O calendário ocupa a largura e a altura úteis da área à direita da sidebar, com fundo do tema e sem faixa azul. Em telas estreitas, começa na visualização semanal e mantém controles e células utilizáveis.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint dos dois componentes alterados, `npm.cmd run build` e `git diff --check` passaram. A rota autenticada não foi inspecionada visualmente em navegador.

**Limitações e demonstração:** A inspeção visual com dados reais exige sessão autenticada. Abrir a rota em desktop e mobile, verificar o fundo, a largura da grade, filtros, mudança de mês/semana/dia e painel de eventos.


## 2026-11-23 — Correção da responsividade do calendário

**Contexto:** A primeira revisão retirou o fundo azul e a moldura, mas a captura em celular mostrou filtros altos, cartões de resumo sobrepostos e pouco espaço para a grade. A referência fornecida foi o calendário mensal do Google no telefone.

**Problema:** A visualização mudava automaticamente para semana abaixo de 640px; controles e resumo disputavam largura e altura. O texto “1 edital” também ocupava mais que a largura de uma célula mensal.

**Solução:** O calendário abre em mês em todas as larguras e mantém a troca manual para semana e dia. Os filtros existentes foram colocados num popover acionado por um único botão com contagem de filtros ativos. No celular, o resumo do período fica em uma seção expansível, a legenda ocupa apenas telas maiores, os controles podem quebrar linha sem sobreposição e cada dia exibe somente a contagem numérica de editais (com rótulo completo acessível).

**Decisões técnicas:** A consulta, filtros, estados, calendário e painel do dia permanecem os mesmos; só muda sua apresentação. O popover reutiliza os componentes já instalados. As células e cabeçalhos têm tamanhos próprios para telas estreitas. A alteração da visão inicial para mês responde à referência visual fornecida.

**Arquivos afetados:** `features/opportunities/saved-opportunities-workspace.tsx`, `app/globals.css` e este registro.

**Comportamento esperado:** Em telefone, a grade mensal de sete colunas aparece logo abaixo de um cabeçalho compacto, sem texto invadindo células vizinhas. Filtros ficam acessíveis por um botão; o resumo pode ser expandido quando necessário. Em desktop, a grade continua ocupando a área disponível.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint do componente, `npm.cmd run build` e `git diff --check` passaram. A rota autenticada não foi inspecionada visualmente em navegador.

**Limitações e demonstração:** A verificação visual autenticada em navegador ainda é necessária. Abrir `/oportunidades/salvos?visualizacao=calendar` em 390px e desktop, expandir filtros e resumo, navegar meses e trocar entre mês, semana e dia.


## 2026-11-23 — Refinamento visual do perfil da empresa

**Contexto:** A rota `/oportunidades/perfil` apresenta dados cadastrais, CNAEs, descrição para matching, produtos e serviços e preferências. A referência visual fornecida mostra identidade no topo, navegação compacta, cartões de conteúdo e uma coluna lateral de resumo.

**Problema:** A tela anterior era uma sequência única de cartões extensos, com pouca hierarquia entre identidade da empresa, seções editáveis e metadados do perfil.

**Solução:** O cabeçalho agora destaca nome, razão social, CNPJ e porte; uma navegação por âncoras leva às seções existentes. Em telas largas, os formulários ficam na coluna principal e um resumo cadastral e do matching fica na lateral. Em telas estreitas, o layout volta a uma coluna e a navegação horizontal pode rolar. A grade de dados legais usa duas colunas quando há espaço.

**Decisões técnicas:** O refinamento segue os tokens de cor e componentes `Card`, `Badge` e `Button` existentes. Nenhum campo, texto contratual, limite, permissão, validação, estado de edição ou chamada de API foi alterado. Os links de seção apenas navegam dentro da página.

**Arquivos afetados:** `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** A identidade da empresa e as seções ficam mais fáceis de localizar; as ações de salvar em cada seção e a submissão do matching continuam funcionando como antes.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint do componente, `npm.cmd run build` e `git diff --check` passaram. A alternância com dados reais não foi inspecionada em navegador autenticado.

**Limitações e demonstração:** A página exige sessão autenticada e dados empresariais para inspeção visual real. Abrir `/oportunidades/perfil` em desktop e celular, percorrer as âncoras e testar a edição/salvamento nas seções autorizadas.

## 2026-11-23 — Seções do perfil no mesmo painel

**Contexto:** O refinamento visual adicionou links de âncora no cabeçalho do perfil empresarial.

**Problema:** Os links rolavam a página até uma seção distante; a navegação deve trocar o conteúdo do painel no lugar.

**Solução:** As quatro opções agora são botões de seleção local. Apenas a seção escolhida aparece na coluna principal, enquanto o cabeçalho e o resumo lateral permanecem. O estado dos campos continua no componente pai e não é apagado ao alternar de seção.

**Decisões técnicas:** A aba inicial é Dados cadastrais. `aria-pressed` informa a seleção; a navegação usa os componentes `Button` existentes. Nenhum endpoint, limite, permissão ou rotina de salvamento foi alterado.

**Arquivos afetados:** `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** Selecionar Matching, Produtos e serviços ou Preferências substitui o painel principal sem mudar a posição da página; valores não salvos continuam preenchidos ao voltar à seção.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint do componente, `npm.cmd run build` e `git diff --check` passaram. A alternância com dados reais não foi inspecionada em navegador autenticado.

**Limitações e demonstração:** Abrir `/oportunidades/perfil` com uma conta autorizada, editar um campo, alternar de seção e voltar para confirmar que o valor permanece.


## 2026-11-23 — Descrições dos CNAEs no perfil

**Contexto:** O contrato de perfil empresarial retorna cada CNAE cadastrado como `{ code, description }`, e a busca do catálogo devolve a descrição ao selecionar um CNAE novo.

**Problema:** A tela mostrava apenas códigos nos CNAEs secundários, inclusive nas etiquetas da edição.

**Solução:** O resumo cadastral mostra código e descrição para CNAE principal e secundários. Na edição, a descrição do principal selecionado aparece abaixo do campo e cada CNAE secundário selecionado mostra código e descrição. Uma descrição vazia recebida do Backend aparece como “Descrição indisponível”, sem inventar atividade.

**Decisões técnicas:** A tela guarda um mapa local de descrições apenas para apresentação. Os estados e payloads de salvamento continuam usando os mesmos códigos; os resultados do catálogo alimentam o mapa quando o usuário seleciona um CNAE.

**Arquivos afetados:** `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** Todos os CNAEs apresentados no perfil têm uma descrição ao lado do código quando fornecida pela API ou pelo catálogo; a ausência de descrição fica explícita.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint do componente, `npm.cmd run build` e `git diff --check` passaram. Não houve verificação visual com sessão autenticada.

**Limitações e demonstração:** Abrir Dados cadastrais com CNAEs secundários, selecionar um novo CNAE secundário e verificar a etiqueta antes de salvar. O Backend deve retornar descrições para os CNAEs já cadastrados.


## 2026-11-23 — Tabela de atividades econômicas com cópia

**Contexto:** O perfil exibia CNAEs principal e secundários em campos de texto e etiquetas. A referência fornecida organiza as atividades econômicas em tabela com código, tipo, descrição e ações de copiar.

**Problema:** Códigos e descrições extensos eram difíceis de consultar e copiar individualmente.

**Solução:** Os CNAEs selecionados são apresentados em uma tabela de atividades econômicas com quantidade, código formatado, tipo Principal/Secundária e descrição. Cada linha oferece cópia do código e, quando a descrição está disponível, cópia da descrição. CNAEs secundários podem ser removidos na própria linha por quem tem permissão de edição. Os campos de seleção e o salvamento continuam abaixo da tabela.

**Decisões técnicas:** A formatação `XXXX-X/XX` é apenas visual e também usada no texto copiado; os códigos enviados ao Backend não mudam. A tabela usa os componentes existentes de UI e rolagem horizontal em telas estreitas. As alterações ainda não salvas são indicadas no cabeçalho; copiar gera toast de sucesso ou erro. Não foi acrescentada atualização automática que pudesse descartar edições locais.

**Arquivos afetados:** `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** O usuário lê e copia código ou descrição de cada CNAE; alterações na seleção aparecem imediatamente na tabela e só são persistidas ao salvar.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint do componente, `npm.cmd run build` e `git diff --check` passaram. A interação com clipboard e sessão autenticada não foi testada no navegador.

**Limitações e demonstração:** Abrir Dados cadastrais, copiar código e descrição, adicionar/remover CNAE secundário e salvar. A área de transferência depende das permissões do navegador e a tela depende de sessão empresarial autenticada.


## 2026-11-23 — Formatação dos campos de CNAE e sugestão inicial

**Contexto:** Os campos de seleção de CNAE compartilham o autocomplete do catálogo oficial. No perfil, o código cadastrado era carregado no campo de CNAE principal, fazendo a busca mostrar sugestão assim que a página abria; os dois campos também exibiam códigos sem pontuação.

**Problema:** A sugestão parecia um erro ou popover persistente no carregamento inicial, e o formato do código nos inputs diferia do padrão `XXXX-X/XX` exibido na tabela.

**Solução:** Os inputs do perfil formatam visualmente os códigos enquanto armazenam somente os sete dígitos. O campo principal não consulta nem abre sugestões pelo valor carregado inicialmente; após a pessoa editar o campo, as sugestões e a validação do catálogo voltam a funcionar normalmente. O campo para adicionar CNAE secundário continua pesquisando enquanto a pessoa digita.

**Decisões técnicas:** O autocomplete ganhou opções explícitas de formatação visual e busca inicial, preservando o padrão antigo para outros usos do componente. A resposta selecionada continua entregando código sem pontuação aos estados e ao Backend. Não muda validação, autorização ou payload.

**Arquivos afetados:** `features/company-access/components/cnae-autocomplete.tsx`, `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** O CNAE principal existente aparece formatado sem abrir sugestões; ao editar, o catálogo responde após a digitação. O input de CNAE secundário mostra a mesma máscara durante a digitação e ainda permite pesquisar por descrição.

**Validações executadas:** `node node_modules/typescript/bin/tsc --noEmit`, lint dos dois componentes e `git diff --check` passaram. Não houve verificação com navegador autenticado após o ajuste.

**Limitações e demonstração:** Abrir `/oportunidades/perfil` e confirmar que o campo principal não abre sugestões automaticamente; digitar um CNAE em ambos os campos, selecionar resultado e salvar para conferir que o backend continua recebendo o código numérico normalizado.


## 2026-11-23 — Raios menores no perfil empresarial

**Contexto:** O refinamento visual do perfil introduziu cantos arredondados em cabeçalho, tabela CNAE e blocos de edição.

**Problema:** Os cartões e contêineres estavam com raio visual maior do que o desejado.

**Solução:** Reduzi os raios principais de xl/lg para md nos elementos de seção e mantive a estrutura, as cores e o comportamento.

**Decisões técnicas:** Alteração apenas de classes Tailwind no perfil.

**Arquivos afetados:** `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** Cabeçalho, tabela CNAE, ofertas e estado vazio usam cantos menos arredondados e mais discretos.

**Validações executadas:** lint do componente e `git diff --check` passaram. Não houve inspeção visual autenticada.

**Limitações e demonstração:** Conferir `/oportunidades/perfil` em desktop e celular.


## 2026-11-23 — Remover porte do cabeçalho do perfil

**Contexto:** O cabeçalho do perfil da empresa mostrava um badge de porte ao lado do nome empresarial.

**Problema:** Essa informação ocupava espaço no topo apesar de já estar disponível na seção cadastral e no resumo lateral.

**Solução:** Removido o badge de porte do cabeçalho. O dado permanece nas áreas cadastrais existentes.

**Decisões técnicas:** Ajuste somente de apresentação.

**Arquivos afetados:** `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** O cabeçalho mostra apenas identidade empresarial; o porte segue consultável no perfil.

**Validações executadas:** lint do componente e `git diff --check` passaram.

**Limitações e demonstração:** Conferir `/oportunidades/perfil`.


## 2026-11-23 — Copiar e formatar CNPJ no perfil

**Contexto:** O CNPJ empresarial aparece no cabeçalho, nos dados cadastrais e no resumo lateral.

**Problema:** O identificador era mostrado sem máscara e não havia ação de cópia.

**Solução:** Todas as exibições usam a formatação oficial `00.000.000/0000-00`. O cabeçalho agora tem um botão acessível para copiar o CNPJ formatado, com retorno de sucesso ou erro.

**Decisões técnicas:** Reutilizado o formatador já existente em `features/company-access/utils/formatters/formatCnpj.ts`; o valor original do DTO não é alterado. A cópia usa a rotina e os toasts já adotados para copiar CNAEs.

**Arquivos afetados:** `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** O CNPJ aparece formatado em todos os pontos da tela e pode ser copiado pelo controle junto ao cabeçalho.

**Validações executadas:** lint do componente e `git diff --check` passaram.

**Limitações e demonstração:** Abrir `/oportunidades/perfil`, conferir cabeçalho, dados cadastrais e resumo lateral, e acionar “Copiar CNPJ da empresa”.


## 2026-11-23 — Ajustes de responsividade do perfil da empresa

**Contexto:** As capturas do perfil em telas estreitas mostraram conteúdo cortado, abas parcialmente fora da tela e a tabela de CNAEs exigindo largura horizontal excessiva.

**Problema:** O menu de seções dependia de rolagem horizontal, enquanto a tabela mantinha colunas largas mesmo em celular. Nomes empresariais e cartões também podiam impor uma largura mínima maior que a área disponível.

**Solução:** O menu passou a usar duas colunas em telas pequenas e quebra de linha em rótulos. A tabela de CNAEs continua em colunas em telas largas e vira blocos empilhados em celulares e tablets, preservando cópia de código/descrição e remoção de secundários. Foram adicionadas restrições de largura mínima aos cartões, campos e colunas principais, além de alvos de toque maiores para as ações móveis.

**Decisões técnicas:** Reutilizados componentes e tokens existentes, sem dependências ou alterações de API. O conteúdo e as ações permanecem os mesmos; apenas a apresentação muda conforme o breakpoint.

**Arquivos afetados:** `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** Em celulares e tablets, o perfil cabe na largura disponível, mostra todas as abas sem corte e apresenta cada CNAE em um bloco legível. Em telas largas, a tabela mantém sua disposição tabular.

**Validações executadas:** ESLint no componente, TypeScript (`tsc --noEmit`) e `git diff --check` passaram. Não foi executada inspeção visual em navegador autenticado.

**Limitações e demonstração:** Conferir `/oportunidades/perfil` em viewport móvel e desktop, inclusive nomes extensos, descrições longas de CNAE e botões de ação.


## 2026-11-24 — Mensagem amigável para credenciais inválidas no login

**Contexto:** Em produção, uma tentativa de login com senha incorreta exibia no toast o erro minificado React #441.

**Problema:** A Server Action lançava exceções para falhas esperadas de autenticação. Em produção, mensagens de exceções vindas do servidor podem ser ocultadas pelo framework e chegar ao cliente apenas como erro interno minificado.

**Solução:** Falhas de credenciais e limite de tentativas agora retornam resultados serializáveis com mensagens apropriadas. O formulário exibe essas mensagens no toast. Falhas inesperadas de transporte mostram uma mensagem genérica e não repassam detalhes internos do React ou do servidor.

**Decisões técnicas:** Mantido o fluxo de sucesso atual: gravação de cookies httpOnly e redirecionamento. Apenas falhas esperadas passaram a usar retorno tipado no lugar de exceções.

**Arquivos afetados:** `features/auth/actions/login.action.ts`, `components/login-form.tsx` e este registro.

**Comportamento esperado:** Senha ou e-mail incorretos mostram “E-mail ou senha incorretos. Confira os dados e tente novamente.”; falhas inesperadas mostram uma mensagem genérica amigável.

**Validações executadas:** ESLint nos dois arquivos alterados, `tsc --noEmit` e `git diff --check` passaram. Não executei testes nem reproduzi o login em produção.

**Limitações e demonstração:** Conferir `/login` com credenciais inválidas e com credenciais válidas em ambiente de produção.


## 2026-11-24 — Padronizar erros nas telas de autenticação

**Contexto:** Após corrigir o toast de senha inválida, foi feita uma revisão das demais telas de autenticação para verificar se falhas de servidor poderiam aparecer como erro React minificado ou como mensagem técnica.

**Problema:** As ações de cadastro, conclusão de cadastro e solicitação de onboarding lançavam erros ou enviavam mensagens brutas da API para os formulários. O formulário de conclusão também capturava exceções de redirecionamento como se fossem falhas comuns.

**Solução:** Ações passaram a retornar mensagens seguras para erros esperados e genéricos para falhas técnicas. Os formulários exibem esses resultados sem expor `error.message` de exceções inesperadas. O redirecionamento legítimo do Next durante conclusão é relançado para manter a navegação.

**Decisões técnicas:** Mantida a validação local dos esquemas, os estados dos formulários e os fluxos existentes de cookies/sessão. O retorno serializável segue o padrão recomendado pelo Next para resultados de Server Actions; respostas da API são mapeadas por status conhecido ou para texto genérico.

**Arquivos afetados:** `app/(auth)/register/page.tsx`, `app/(auth)/register/onboarding/page.tsx`, `app/onboarding/complete/page.tsx`, `components/login-form.tsx`, `components/register-form.tsx`, `features/auth/actions/login.action.ts`, `features/auth/components/login-form.tsx`, `features/auth/components/onboarding-form.tsx`, `features/auth/components/register-form.tsx` e este registro.

**Comportamento esperado:** Erros de credenciais, cadastro duplicado, limite de tentativas, dados inválidos e sessão expirada exibem mensagens claras. Exceções de framework, transporte ou backend não aparecem diretamente no toast.

**Validações executadas:** ESLint nos arquivos de autenticação alterados, `tsc --noEmit` e `git diff --check` passaram. Não executei testes nem reproduzi chamadas reais ao backend.

**Limitações e demonstração:** Validar `/login`, `/register`, `/register/onboarding` e `/onboarding/complete` com respostas de erro controladas e verificar o redirecionamento no fluxo bem-sucedido de conclusão.


## 2026-11-24 — Lista de palavras-chave em produtos e serviços

**Contexto:** Na seção Produtos e serviços do perfil da empresa, palavras-chave eram editadas em uma caixa de texto com uma palavra por linha.

**Problema:** O formato em texto livre não deixava claro quais palavras já estavam registradas e dificultava remover uma palavra individualmente.

**Solução:** Cada item agora apresenta suas palavras-chave em uma lista visual de etiquetas removíveis e inclui um campo para adicionar uma palavra por vez. A tecla Enter e o botão Adicionar inserem a palavra na lista; duplicatas não são aceitas e o limite segue em 20 palavras-chave de até 50 caracteres.

**Decisões técnicas:** O estado continua usando `Offering.keywords: string[]` e o contrato do endpoint não muda. Um texto ainda no campo precisa ser adicionado ou apagado antes de salvar, evitando que seja descartado silenciosamente.

**Arquivos afetados:** `features/profile/company-matching-app.tsx` e este registro.

**Comportamento esperado:** Em cada produto ou serviço, a pessoa consegue adicionar palavras-chave individualmente, removê-las por botão acessível e salvar a lista no formato já esperado pelo backend.

**Validações executadas:** ESLint no componente, `tsc --noEmit` e `git diff --check` passaram. Não executei testes.

**Limitações e demonstração:** Abrir `/oportunidades/perfil`, selecionar Produtos e serviços, adicionar palavras-chave com Enter e com o botão, remover uma etiqueta e salvar.


## 2026-11-24 — Reduzir o tamanho do painel de notificações

**Contexto:** O popover aberto pela campainha cobria uma área grande da tela, conforme a captura enviada.

**Problema:** A largura máxima de 42rem, o cabeçalho espaçoso, ícones de 48px e linhas com altura mínima de 96px deixavam o painel e cada notificação visualmente grandes.

**Solução:** Reduzi a largura máxima para 28rem, o espaçamento do cabeçalho e rodapé, o tamanho dos ícones e da tipografia das notificações e a altura mínima das linhas. Também reduzi a altura máxima da lista rolável.

**Decisões técnicas:** Mantidas as mesmas ações, a exibição de até cinco itens, os estados de carregamento/erro/vazio e os tokens de cor. A largura ainda se ajusta ao viewport em dispositivos pequenos.

**Arquivos afetados:** `features/opportunities/components/notification-bell.tsx` e este registro.

**Comportamento esperado:** O painel da campainha ocupa menos espaço no desktop e continua cabendo em telas estreitas; notificações individuais ficam mais compactas e a lista rola quando necessário.

**Validações executadas:** ESLint no componente, `tsc --noEmit` e `git diff --check` passaram. Não foi feita inspeção visual no navegador.

**Limitações e demonstração:** Abrir o popover da campainha em desktop e celular; verificar estados com notificações, lista vazia e lista longa.

