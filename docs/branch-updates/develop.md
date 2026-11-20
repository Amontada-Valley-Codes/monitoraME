# Atualizações da branch develop

## 2026-11-19 — Cadastro de empresa por CNPJ

- **Contexto:** a criação de empresa usava uma revisão única após a consulta e não separava endereço, CNAEs e confirmação final.
- **Problema:** faltavam CNAEs secundários no contrato local e uma experiência guiada para revisar os dados antes do POST.
- **Solução:** a rota `/request-access/company` apresenta quatro etapas: consulta, empresa, endereço e CNAEs, e revisão. O formulário usa React Hook Form e o schema Zod existente. O proxy autenticado continua enviando o token Bearer ao backend. Foi criada uma página de continuação com o identificador retornado pelo cadastro.
- **Decisões técnicas:** consulta e criação passam pelos proxies privados existentes; a nova tela aceita CNPJ numérico com ou sem máscara conforme o contrato desta tarefa; dados opcionais vazios viram `null`; CNAEs são normalizados para dígitos e rejeitam duplicidade; o CEP usa ViaCEP porque não foi encontrado serviço de CEP no projeto. Erros 409 preservam mensagens úteis do backend, mas escondem mensagens de restrição de banco. O envio usa uma chave de idempotência estável durante tentativas na mesma tela.
- **Arquivos afetados:** `app/request-access/company/page.tsx`, `app/request-access/company/onboarding/[companyId]/page.tsx`, `features/company-access/components/company-registration-wizard.tsx`, `features/company-access/domain/company-registration.ts`, `features/company-access/domain/company-registration.test.ts`, `features/company-access/infrastructure/company-access-api.ts`, `features/company-access/infrastructure/company-lookup-route.server.ts`, `features/company-access/infrastructure/company-routes.server.ts`, `features/company-access/infrastructure/company-routes.test.ts`, `features/company-access/infrastructure/backend.server.ts`.
- **Comportamento esperado:** CNPJ inválido não chega à API; a consulta preenche campos editáveis; validação impede avanço com dados obrigatórios incompletos; CEP pode fornecer o código IBGE; a revisão envia o DTO sem máscaras e segue para a continuação da empresa após 201.
- **Validações:** 21 testes de domínio e rotas passaram; `tsc --noEmit`, ESLint direcionado e `next build` concluíram sem erros. O primeiro build identificou a necessidade de `instant = false` na rota dinâmica; após o ajuste, o segundo build passou. Os últimos ajustes de propagação de `Retry-After` foram verificados com teste direcionado, TypeScript e lint, mas não com novo build.
- **Limitações:** o backend não define rota de onboarding da empresa no contrato fornecido, então a página de continuação é local e leva à configuração de assinatura existente. A interface não foi testada visualmente em navegador nem houve teste de integração de todos os estados HTTP na UI. A espera de 429 respeita `Retry-After` em segundos quando presente e usa dez segundos como fallback. O rascunho persiste entre etapas, mas não entre recargas da página.
- **Como demonstrar:** abra `/request-access/company` autenticado, consulte um CNPJ válido ou use “Preencher manualmente”, complete as etapas e revise. Para verificar o payload sem criar uma empresa, use os testes de `company-registration.test.ts` e `company-routes.test.ts`.

### Correção do envio do cartão CNPJ — 2026-11-19

- **Contexto e problema:** o fluxo anterior já tinha um componente para enviar o cartão CNPJ, mas o novo wizard redirecionava após `POST /companies` e deixava esse componente inacessível. A página de continuação não fazia upload.
- **Solução:** após a criação da empresa, o wizard exibe `DocumentsStep` com `id`, CNPJ e porte retornados ou confirmados no cadastro. O usuário pode anexar PDF, PNG ou JPEG de até 5 MB; a validação local verifica tamanho, tipo e assinatura antes de enviar para `POST /companies/me/access-requests/{porte}` pelo proxy autenticado. Após envio, ou ao escolher “Enviar depois”, segue à página de continuação com o `id` da empresa.
- **Decisões técnicas:** reutilização do componente e do serviço existentes; a etapa documental aparece depois das quatro etapas de cadastro e não altera o payload de `POST /companies`. O componente aceita um destino opcional para preservar seu uso anterior na rota de pagamento.
- **Arquivos afetados:** `features/company-access/components/company-registration-wizard.tsx`, `features/company-access/components/documents-step.tsx`, `docs/branch-updates/develop.md`.
- **Comportamento esperado:** o upload fica visível imediatamente depois de “Cadastrar empresa”; erro no envio mantém o arquivo e permite nova tentativa. A opção de enviar depois continua explícita.
- **Validações:** `tsc --noEmit`, ESLint direcionado, 21 testes de domínio/rotas e `next build` passaram. Não foi realizado teste visual em navegador nem envio real ao backend.
- **Limitações:** a opção “Enviar depois” depende de outro ponto do produto para retomar o envio; a página de continuação não oferece esse retorno. Não foi realizado envio real ao backend nesta correção.
- **Como demonstrar:** conclua o cadastro na etapa de revisão e observe o formulário de cartão CNPJ antes da navegação para `/request-access/company/onboarding/{id}`.

### Anexo antes da revisão e envio no cadastro — 2026-11-19

- **Contexto e problema:** a orientação anterior para enviar o cartão após criar a empresa não correspondia ao fluxo desejado. O anexo precisa existir antes da revisão e seguir com o clique em “Cadastrar empresa”.
- **Solução:** o cartão CNPJ é selecionado na etapa “Endereço e CNAEs” e aparece no resumo da revisão. O avanço exige um arquivo válido. O navegador envia dados e arquivo juntos, em `multipart/form-data`, para `POST /api/companies`. O proxy valida ambos antes de criar e, na mesma requisição do navegador, usa os contratos atuais do backend: `POST /companies` com JSON, renova a sessão e envia o arquivo para `POST /companies/me/access-requests/{porte}`. Se a empresa for criada e somente o upload falhar, a resposta inclui o `id` e o wizard oferece nova tentativa apenas do arquivo, sem repetir o cadastro.
- **Decisões técnicas:** o backend atual não aceita multipart em `POST /companies`; a coordenação no proxy preserva as rotas vigentes sem alterar o repositório Backend. O upload usa o token renovado após a criação. O arquivo não é persistido entre recargas.
- **Arquivos afetados:** `features/company-access/components/company-registration-wizard.tsx`, `features/company-access/components/documents-step.tsx`, `features/company-access/infrastructure/company-access-api.ts`, `features/company-access/infrastructure/company-routes.server.ts`, `features/company-access/infrastructure/company-routes.test.ts`, `docs/branch-updates/develop.md`.
- **Comportamento esperado:** o usuário seleciona o arquivo antes da revisão; ao clicar em cadastrar faz uma única chamada ao proxy; cadastro e upload concluídos seguem ao onboarding. Falha parcial preserva o identificador e não cria a empresa de novo na tentativa de envio do cartão.
- **Validações:** 23 testes direcionados passaram, incluindo envio conjunto e falha parcial; `tsc --noEmit`, ESLint direcionado e `next build` concluíram sem erros.
- **Limitações:** as duas operações do backend não são transacionais. Se o upload falhar após o `201` de criação, a empresa já existe e a interface mostra a etapa de recuperação. Não houve validação contra backend remoto nem inspeção visual em navegador.
- **Como demonstrar:** anexe um cartão CNPJ válido na terceira etapa, avance para a revisão e confira o nome do arquivo. “Cadastrar empresa” deve chamar apenas `/api/companies` no navegador; em teste, o proxy executa as duas chamadas do backend.

## 2026-11-19 — Destino após login conforme assinatura ativa

- **Contexto:** o login ativo usa `components/login-form.tsx` e a Server Action `features/auth/actions/login.action.ts`. O backend inclui `entitlements` no token de acesso emitido durante o login.
- **Problema:** o formulário sempre enviava `/assinatura` como `returnTo` padrão, levando contas com assinatura ativa de oportunidades ou do módulo analítico para a escolha de perfil.
- **Solução:** sem destino explícito, a action usa as permissões emitidas pelo backend: `OPPORTUNITIES` abre `/oportunidades`, `ANALYTICS` abre `/analitico`, e ausência de ambas abre `/assinatura`. `ADMIN` continua em `/admin`. Destinos explícitos válidos continuam prioritários, e as rotas de oportunidades foram incluídas na validação de `returnTo`.
- **Decisões técnicas:** a escolha da tela é apenas navegação; as permissões reais continuam validadas pelo backend e pelos gates das rotas. O token é lido apenas no servidor. Se o token não contém permissões reconhecidas, o comportamento anterior de escolha de perfil é mantido. Se um token traz as duas permissões, oportunidades tem precedência como destino padrão.
- **Arquivos afetados:** `features/auth/actions/post-login-destination.ts`, `features/auth/actions/post-login-destination.test.ts`, `features/auth/actions/login.action.ts`, `app/login/page.tsx`, `components/login-form.tsx`, `shared/auth/return-to.ts`, `shared/auth/return-to.test.ts`, `docs/branch-updates/develop.md`.
- **Comportamento esperado:** login comum com assinatura ativa entra diretamente no módulo contratado; login sem assinatura continua em `/assinatura`; URL `returnTo` válida preserva o destino solicitado; `ADMIN` entra em `/admin`.
- **Validações:** 21 testes direcionados passaram (`post-login-destination` e `return-to`); `tsc --noEmit`, ESLint direcionado, `next build` e `git diff --check` concluíram sem erros. Não foi feito login real contra o backend remoto.
- **Limitações:** não foi testado login real contra backend remoto nem navegação visual em navegador. A decisão depende dos `entitlements` do token de login emitido pelo backend.
- **Como demonstrar:** entre com uma conta cuja assinatura ativa conceda `OPPORTUNITIES` ou `ANALYTICS` sem parâmetro `returnTo`; confira o destino. Entre com conta sem assinatura para verificar a escolha de perfil.
## 2026-11-19 — Apresentação dos editais compatíveis

- **Contexto:** a tela de editais compatíveis atende empresas com acesso a oportunidades e usa os resultados de matching do Backend.
- **Problema:** o fundo azul destoava do Kanban e a falha de consulta mostrava apenas uma mensagem genérica, sem ação de recuperação.
- **Solução:** a tela usa o fundo padrão da plataforma, mantém o título visível e apresenta estados de erro e ausência de resultados com mensagens específicas e ações para tentar novamente ou atualizar o matching.
- **Decisões técnicas:** o estado pendente usa `refreshStatus` recebido da API; os filtros permanecem após falha. Nenhum score é calculado no cliente.
- **Arquivos afetados:** `features/opportunities/matching-page.tsx` e este registro.
- **Comportamento esperado:** a tela mantém a identidade visual do Kanban; falhas oferecem nova tentativa e listas vazias orientam a próxima ação.
- **Validações:** inspeção do código e contratos locais; não houve validação visual em navegador nem chamada ao Backend remoto.
- **Limitações:** a apresentação do estado pendente depende de `refreshStatus` retornado pelo Backend.
- **Como demonstrar:** abra `/oportunidades/compativeis` com resultados, resposta vazia e falha de rede; observe o fundo, as mensagens e os botões.
### Fallback de editais filtrados por software — 2026-11-19

- **Contexto e problema:** o serviço de matching pode falhar ou retornar uma lista vazia durante a demonstração. O usuário forneceu 21 editais do PNCP filtrados pelo termo “Software”.
- **Solução:** os 21 registros foram centralizados em uma fixture. Quando a consulta falha ou retorna vazia na primeira página, a tela mostra esses exemplos, com link direto ao PNCP e nova tentativa de consulta após falha.
- **Decisões técnicas:** o fallback só aparece após o controle de acesso e não substitui respostas de autorização (`401`, `402`, `403`). Scores estáveis de 70 a 95 são gerados apenas para apresentação e identificados como ilustrativos no aviso da tela; não são resultados do algoritmo. Dados de prazo e situação continuam derivados dos registros fornecidos.
- **Arquivos afetados:** `features/opportunities/software-editais.fixture.json`, `features/opportunities/software-editais.ts`, `features/opportunities/matching-page.tsx`, `features/opportunities/components/matching-opportunity-card.tsx` e este documento.
- **Comportamento esperado:** respostas reais têm prioridade; falha ou lista inicial vazia mostra os exemplos. Os cards demonstrativos abrem a publicação oficial.
- **Validações:** `npm.cmd exec tsc -- --noEmit` passou. Sem validação visual ou consulta ao Backend remoto.
- **Limitações:** a seleção inicial foi feita pelo termo “Software”, sem avaliação de elegibilidade; os scores demonstrativos não devem ser usados para decisões.
- **Como demonstrar:** abra `/oportunidades/compativeis` com acesso autorizado e simule resposta vazia ou erro da consulta; confira a lista de exemplos e seus links para o PNCP.
### Apresentação direta do fallback — 2026-11-19

- **Contexto e problema:** o aviso acima dos editais demonstrativos ocupava espaço e repetia a indicação de demonstração.
- **Solução e decisão técnica:** removido o bloco de mensagem acima da lista; os cards do fallback aparecem diretamente. A identificação de dados demonstrativos permanece no cabeçalho e no rodapé da tela.
- **Arquivos afetados:** `features/opportunities/matching-page.tsx` e este documento.
- **Comportamento esperado:** quando o fallback é usado, a lista aparece sem faixa informativa adicional.
- **Validações:** inspeção da alteração e `git diff --check`; sem validação visual ou consulta remota.
- **Limitações:** o fallback continua usando scores ilustrativos e os editais fornecidos anteriormente.
- **Como demonstrar:** abra `/oportunidades/compativeis` com resposta vazia da consulta e observe os cards logo após os controles.
### Salvamento dos editais do fallback — 2026-11-19

- **Contexto e problema:** os editais fornecidos para o fallback existem no PNCP, mas seus cards não ofereciam a ação de salvar.
- **Solução:** os cards demonstrativos usam o mesmo botão e rota de salvamento dos editais reais. O botão bloqueia novos salvamentos quando `prazo_proposta_final` expirou ou está ausente/inválido; editais já salvos continuam removíveis.
- **Decisões técnicas:** a restrição de prazo é aplicada apenas aos cards do fallback e é conferida novamente no clique. O Backend continua responsável por validar a operação e a disponibilidade do edital.
- **Arquivos afetados:** `features/opportunities/components/matching-opportunity-card.tsx`, `features/opportunities/components/save-opportunity-button.tsx`, `features/opportunities/software-editais.ts` e este documento.
- **Comportamento esperado:** editais do fallback com prazo futuro podem ser salvos na carteira; os vencidos ou sem prazo têm botão desabilitado com descrição acessível.
- **Validações:** checagem TypeScript, ESLint direcionado e `git diff --check`; sem chamada ao Backend remoto ou inspeção visual.
- **Limitações:** a data do navegador orienta o bloqueio na interface; a decisão final de salvar pertence ao Backend.
- **Como demonstrar:** abra `/oportunidades/compativeis` com fallback ativo, compare um edital com prazo futuro e outro vencido, e tente salvar o primeiro.
### Remoção de Minhas oportunidades da sidebar — 2026-11-19

- **Contexto e problema:** a navegação lateral de Oportunidades exibia o item “Minhas oportunidades”, que não deve aparecer nesse menu.
- **Solução e decisão técnica:** o item e seu ícone foram removidos de `workspaceNavigation`. A rota `/oportunidades/carteira` e seu conteúdo não foram alterados.
- **Arquivos afetados:** `features/opportunities/components/opportunity-sidebar.tsx` e este documento.
- **Comportamento esperado:** a sidebar mantém “Editais compatíveis” e deixa de mostrar “Minhas oportunidades”.
- **Validações:** inspeção do código, ESLint direcionado e `git diff --check`.
- **Limitações:** não houve inspeção visual no navegador.
- **Como demonstrar:** abra qualquer tela do módulo Oportunidades e confira os links da sidebar.
### Preservação do login na consulta de editais compatíveis — 2026-11-19

- **Contexto e problema:** a tela consultava `/api/opportunities/matches` ao carregar. Uma resposta `401` desse recurso acionava o fluxo global de encerramento de sessão, inclusive quando o problema era restrito à consulta de matching.
- **Solução:** a consulta de matches usa tratamento de autenticação passivo no cliente: o erro é devolvido à tela sem apagar a sessão ou redirecionar. O proxy só limpa cookies quando a renovação da sessão é rejeitada, e não quando apenas o endpoint de oportunidades responde com erro. O fallback de editais também cobre `401` dessa consulta.
- **Decisões técnicas:** o controle de acesso da área continua responsável por validar autenticação e permissões; a exceção passiva vale somente para a listagem de matches. Rejeições reais do refresh continuam encerrando a sessão no proxy.
- **Arquivos afetados:** `lib/http/api-client.ts`, `features/opportunities/opportunities-api.ts`, `features/opportunities/opportunities-routes.server.ts`, `features/opportunities/matching-page.tsx`, `features/opportunities/board-proxy.server.test.ts` e este documento.
- **Comportamento esperado:** um `401` apenas na listagem não desloga o usuário; a tela exibe o fallback após passar pelo controle de acesso.
- **Validações:** teste direcionado do proxy, TypeScript, ESLint direcionado e `git diff --check`.
- **Limitações:** não houve verificação com o Backend remoto nem navegação visual autenticada.
- **Como demonstrar:** com acesso válido à área, faça `/api/opportunities/matches` responder `401` e confirme que a sessão permanece ativa e a lista demonstrativa aparece.
### Correção de pureza no botão Salvar — 2026-11-19

- **Contexto e problema:** a CI apontou `react-hooks/purity` porque o bloqueio de editais vencidos chamava `Date.now()` durante a renderização do botão.
- **Solução:** o horário é atualizado em efeito no cliente e armazenado em estado; a checagem no clique continua usando o horário corrente para evitar salvamento após o vencimento.
- **Decisões técnicas:** a atualização periódica só ocorre nos botões que exigem bloqueio por prazo. Antes da primeira leitura do relógio, o salvamento fica desabilitado.
- **Arquivos afetados:** `features/opportunities/components/save-opportunity-button.tsx` e este documento.
- **Comportamento esperado:** editais do fallback com prazo futuro podem ser salvos; editais vencidos continuam bloqueados, sem chamada impura durante renderização.
- **Validações:** ESLint direcionado, checagem TypeScript e `git diff --check`.
- **Limitações:** não houve verificação visual nem salvamento contra o Backend remoto.
- **Como demonstrar:** abra Editais compatíveis com o fallback, verifique o botão em um edital com prazo futuro e outro vencido.
### Correção de tipagem dos editais demonstrativos — 2026-11-19

- **Contexto e problema:** a CI apontou `TS2322` em `software-editais.ts` porque o `status` do resultado de `map` foi inferido como `string`, incompatível com o tipo `Opportunity`.
- **Solução e decisão técnica:** o retorno do mapeamento foi tipado explicitamente como `Opportunity`, preservando os valores `open` e `closed` do contrato.
- **Arquivos afetados:** `features/opportunities/software-editais.ts` e este documento.
- **Comportamento esperado:** o fallback mantém os mesmos registros e estados, com compilação TypeScript válida.
- **Validações:** checagem TypeScript e `git diff --check`.
- **Limitações:** não houve verificação visual ou consulta ao Backend remoto.
- **Como demonstrar:** execute `npm.cmd exec tsc -- --noEmit` e abra a tela de editais compatíveis com o fallback ativo.
# Atualizações da branch `develop`

## 2026-11-20 — Correção da integração do perfil de matching da empresa

- **Contexto:** a tela `/oportunidades/perfil` consulta dados cadastrais, perfil declarado, produtos e serviços, preferências e permissões por cinco requisições paralelas; as rotas autenticadas do perfil usam cookies httpOnly no frontend e um proxy servidor para o Backend.
- **Problema:** o proxy de perfil passava o objeto já parseado do PATCH ao `transformRequest` do Axios sem serializá-lo. O Axios exige uma representação transportável e rejeitava a chamada antes de haver resposta HTTP (`ERR_BAD_REQUEST`), que era convertida no erro genérico de serviço indisponível. O código também ocultava qual GET falhou quando uma das cinco consultas rejeitava.
- **Solução:** o proxy serializa o corpo PATCH com `JSON.stringify`; respostas HTTP do Backend preservam status, mensagem e `X-Request-ID`; timeout é convertido em 504 e falha de transporte sem resposta em 503 específico. O carregamento indica o recurso e rota que falharam, exibe status e código de suporte quando fornecidos e diferencia falha de conexão sem HTTP.
- **Decisões técnicas:** autenticação segue por cookie httpOnly recebido pelo Route Handler e `Authorization: Bearer` na chamada servidor → Backend. Os GETs mantêm `Promise.all`, agora com contexto de recurso em cada rejeição. O PATCH de `/matching-profile` continua aceitando somente `description`; CNAEs são mantidos em PATCH próprio de `/profile` (`primaryCnaeCode` e `secondaryCnaeCodes`). Ofertas e preferências continuam em seus endpoints específicos. Nenhum `companyId` é enviado pelo cliente. Consulta e edição permanecem sujeitas respectivamente a `MATCHING_READ` e `MATCHING_MANAGE` no Backend.
- **Arquivos afetados:** `features/profile/infrastructure/company-profile-routes.server.ts`; `features/profile/infrastructure/company-profile-routes.server.test.ts`; `features/profile/services/company-matching.service.ts`; `features/profile/company-matching-app.tsx`; `docs/branch-updates/develop.md`.
- **Comportamento esperado:** PATCHs JSON chegam ao Backend como JSON serializado; a tela informa se falhou o perfil legal, perfil de matching, ofertas, preferências ou consulta de permissões. Status 401/403 são apresentados como ausência de autorização sem revelar tokens; erros HTTP e códigos de correlação ajudam suporte a identificar a chamada.
- **Validações executadas:** `npx.cmd eslint features/profile/infrastructure/company-profile-routes.server.ts features/profile/infrastructure/company-profile-routes.server.test.ts features/profile/services/company-matching.service.ts features/profile/company-matching-app.tsx` (passou); `npx.cmd tsc --noEmit` (passou); `npm.cmd run test` (47 arquivos e 329 testes passaram, incluindo os 3 novos testes do proxy); `npm.cmd run build` (passou); `git diff --check` (registrado após a edição).
- **Limitações:** não houve acesso ao ambiente que reportou o erro nem chamada real ao Backend. Portanto não foi identificado qual dos cinco GETs falha naquele ambiente; a nova tela apresentará o endpoint, status HTTP e X-Request-ID na próxima ocorrência. Testes do proxy usam Axios Mock Adapter e não comprovam conectividade, configuração de permissões ou integração real.
- **Como demonstrar:** com uma sessão empresarial, abrir `/oportunidades/perfil`, confirmar o carregamento de todas as seções, editar e salvar a descrição; validar no Backend o PATCH `/companies/me/matching-profile` com corpo JSON contendo apenas `description`. Separadamente, alterar CNAEs e confirmar PATCH `/companies/me/profile` usando `primaryCnaeCode`/`secondaryCnaeCodes`. Para demonstrar diagnóstico, simular 403 ou indisponibilidade em cada GET e verificar que a mensagem identifica a rota; correlacionar o `X-Request-ID` com os logs do proxy/Backend. Verificar ainda que conta com consulta mas sem gestão continua em modo somente leitura.
# Atualizações da branch `develop`

## 2026-11-20 — Nomes das modalidades no perfil da empresa

- **Contexto:** a seção de preferências de matching permite selecionar os códigos de modalidades de contratação aceitos pelo Backend. A documentação do endpoint identifica esses valores como IDs PNCP em string e fornece a correspondência completa para os códigos 1 a 18.
- **Problema:** a interface apresentava apenas números (1 a 18), sem informar ao usuário o significado de cada opção.
- **Solução:** os checkboxes agora exibem o nome da modalidade; o valor enviado e salvo continua sendo o código definido pelo contrato. O texto de apoio foi atualizado para explicar a escolha sem expor detalhe interno do formato da API.
- **Decisões técnicas:** mantida a lista de 18 códigos aceita pelo Backend. Os nomes seguem `C:\Users\praze\www\backend\docs\api-frontend.md`; são rótulos de apresentação e não alteram filtros nem payload (`modalities: string[]`).
- **Arquivos afetados:** `features/profile/company-matching-app.tsx`; `docs/branch-updates/develop.md`.
- **Comportamento esperado:** cada opção mostra uma denominação compreensível, como “Pregão”, “Concorrência” ou “Dispensa de licitação”, e a seleção continua persistindo o código correspondente.
- **Validações executadas:** ESLint e testes direcionados executados após a mudança; resultados registrados na conclusão desta atualização.
- **Limitações:** não houve inspeção visual com sessão empresarial; o contrato confirma os nomes, mas a apresentação final na tela autenticada depende de demonstração no navegador.
- **Como demonstrar:** abrir `/oportunidades/perfil`, ir a “Regiões e modalidades”, conferir os nomes e selecionar uma opção; salvar e confirmar que a preferência aparece marcada ao recarregar.
