# Atualizações da branch `fix-complete-register`

## 2026-11-23 — Normalização de parâmetro ausente na CTA de lead

- **Contexto:** A modal de lead lê códigos municipais opcionais da URL.
- **Problema:** `URLSearchParams.get()` pode retornar `null`, mas `getTceMunicipality()` recebe `string | undefined`, causando erro no TypeScript.
- **Solução:** O último valor alternativo da busca é convertido de `null` para `undefined`, preservando a prioridade dos parâmetros e o comportamento quando nenhum código existe.
- **Decisões técnicas:** Conversão localizada na chamada, sem alterar a função compartilhada nem o contrato dos parâmetros.
- **Arquivos afetados:** `shared/auth/lead-cta-modal.tsx` e este documento.
- **Comportamento esperado:** A modal aceita URLs sem os parâmetros de município e continua reconhecendo qualquer um dos códigos suportados.
- **Validações:** TypeScript em execução; testes não executados.
- **Limitações:** Nenhuma conhecida.
- **Como demonstrar:** Abrir a CTA sem parâmetro municipal e depois com `municipio`, `municipality_tce_code` ou `codigo_municipio`.

## 2026-11-23 — Altura do hero da landing em celular

- **Contexto:** A landing principal tem cabeçalho, hero com texto e seletor municipal, arte e uma seção ilustrada logo abaixo.
- **Problema:** No iPhone 14 (390 × 844), a altura mínima fixa de 530 px do hero deixava a seção seguinte aparecer no fim da primeira tela.
- **Solução:** Para telas de até 700 px de largura e 1000 px de altura, o hero reserva a altura dinâmica restante depois do cabeçalho móvel de 70 px. O conteúdo mantém altura intrínseca e pode crescer quando necessário, enquanto a próxima seção começa depois do primeiro viewport.
- **Decisões técnicas:** Uso de `100svh` para uma altura estável enquanto a barra do Safari está visível; não fixar a altura do conteúdo nem recortar texto ou imagem.
- **Arquivos afetados:** `app/landing/landing.css` e este documento.
- **Comportamento esperado:** Em um iPhone 14, a primeira tela termina dentro do hero; a imagem da seção seguinte só aparece após rolagem.
- **Validações:** `git diff --check` passou. A sessão não dispõe do plugin Browser nem do Playwright local para uma captura visual; a requisição local à landing excedeu o timeout.
- **Limitações:** `svh` evita mudanças com a barra do navegador, mas o resultado final precisa ser conferido no Safari em aparelho real.
- **Como demonstrar:** Abrir `/` em iPhone 14 ou viewport 390 × 844, comparar a primeira tela antes/depois e confirmar que não há imagem da seção seguinte vazando no rodapé.

## 2026-11-23 — Ajustes responsivos da análise municipal

- **Correção após screenshot de iPhone 14:** No viewport 390 × 844, os cards em duas colunas e o conteúdo mínimo dos gráficos causavam corte horizontal. A grade foi alterada para uma coluna no celular; os contêineres da análise usam largura mínima zero e uma coluna fluida. O breadcrumb móvel mostra apenas a seção atual e mantém a busca na mesma linha.
- **Contexto:** A rota `/analitico/municipios` exibe filtros, indicadores e gráficos dentro do shell analítico.
- **Problema:** No screenshot de iPhone 14 (390 × 844), os indicadores apareciam em duas colunas com o segundo cartão cortado; gráficos e cabeçalho também extrapolavam o espaço disponível.
- **Solução:** No celular, os indicadores ficam em uma coluna. O painel e seus filhos usam largura mínima zero e uma coluna fluida para conter gráficos; o cabeçalho mostra só a seção atual e mantém a busca na primeira linha. Os filtros mantêm alvos de toque de 44 px e campos com 16 px em dispositivos com ponteiro coarse.
- **Decisões técnicas:** Ajustes limitados à visão municipal e ao breakpoint mobile; controles continuam em largura total e a análise mantém rolagem vertical normal.
- **Arquivos afetados:** `features/analytics/pages/municipality-detail.tsx`, `app/globals.css` e este documento.
- **Comportamento esperado:** Cada indicador ocupa a largura útil sem mostrar parte do cartão seguinte; gráficos e controles permanecem dentro dos limites da tela, com textos legíveis.
- **Validações:** ESLint, TypeScript e `git diff --check` passaram. A aplicação respondeu em `localhost:3000`; o plugin Browser não está disponível nesta sessão e Playwright não está instalado, então a tela autenticada não pôde ser capturada.
- **Limitações:** A visualização autenticada com gráficos não foi inspecionada no navegador. Validação em aparelho físico ainda necessária para teclado, safe area e gestos.
- **Como demonstrar:** Abrir `/analitico/municipios` numa conta autenticada em largura de 390 px e conferir cartões, controles, rolagem e ausência de corte horizontal.

## 2026-11-23 — Retorno do lead para municípios

- **Contexto:** Depois de solicitar acesso e validar o link enviado por e-mail, a pessoa fica com a conta no status `ONBOARDING`.
- **Problema:** O retorno padrão após validação do link encaminhava o usuário para assinatura, tirando-o da análise municipal que originou o lead.
- **Solução:** A validação do link agora retorna à rota municipal originalmente solicitada, quando disponível, e usa `/analitico/municipios` como destino padrão. Nessa tela, o aviso existente para contas `ONBOARDING` oferece o botão “Concluir cadastro”.
- **Decisões técnicas:** O destino pós-conclusão continua configurado separadamente em `/assinatura`. A conclusão pode ser iniciada a partir do aviso em municípios.
- **Arquivos afetados:** `shared/auth/config.ts`, `features/auth/components/onboarding-token-page.tsx` e este documento. O aviso com o CTA já existe em `features/analytics/pages/municipality-detail.tsx`.
- **Comportamento esperado:** Após abrir o link do lead, a pessoa volta para a análise de municípios e vê a opção para concluir cadastro. Após concluir, segue para assinatura conforme o fluxo existente.
- **Validações:** Lint, TypeScript e navegação no navegador pendentes. Nenhum teste foi executado.
- **Limitações:** A CTA aparece para contas autenticadas com status `ONBOARDING` enquanto o aviso não tiver sido dispensado na sessão atual do navegador.
- **Como demonstrar:** Enviar o formulário de lead na análise municipal, abrir o link de ativação no mesmo navegador e confirmar o retorno para `/analitico/municipios` com o aviso “Concluir cadastro”.

## 2026-11-23 — Preservação dos campos em erros de autenticação

- **Contexto:** Login, cadastro e conclusão de cadastro enviam dados por Server Actions.
- **Problema:** O login usava submissão nativa por `action`, que podia limpar os campos ao receber uma falha; a mensagem para falha de autenticação dependia do texto de erro do servidor.
- **Solução:** O login agora guarda e-mail e senha no estado do componente e chama a ação com os valores atuais, preservando-os após erro. Respostas 401 exibem uma mensagem clara de credenciais inválidas. Cadastro e conclusão continuam mostrando os erros sem resetar os valores digitados.
- **Decisões técnicas:** Campos permanecem no cliente durante a tentativa atual, inclusive a senha, conforme solicitado. O redirecionamento após autenticação bem-sucedida não muda.
- **Arquivos afetados:** `components/login-form.tsx`, `features/auth/actions/login.action.ts` e este documento.
- **Comportamento esperado:** Em uma falha de login, o formulário permanece preenchido e apresenta a mensagem de credenciais inválidas para HTTP 401. Falhas de cadastro e conclusão não limpam os campos.
- **Validações:** Não foram adicionados nem executados testes. ESLint dos arquivos alterados e `npx.cmd tsc --noEmit` passaram; testes não foram executados.
- **Limitações:** Respostas diferentes de HTTP 401 continuam exibindo a mensagem correspondente ao erro retornado pelo serviço.
- **Como demonstrar:** Em `/login`, informar credenciais inválidas e enviar; conferir mensagem e valores mantidos. Em `/register` e `/onboarding/complete`, provocar uma resposta de erro da API e conferir que os campos continuam preenchidos.

## 2026-11-23 — Conclusão do cadastro na tela principal

- **Contexto:** O visitante cria uma conta em `/register`; quem recebeu um acesso inicial conclui o cadastro em `/onboarding/complete`.
- **Problema:** A conclusão usava um formulário e layout antigos, diferentes da tela principal de cadastro.
- **Solução:** As duas rotas usam o mesmo layout e componente de formulário. O modo de conclusão recebe nome, e-mail e telefone da conta inicial, permite revisá-los, solicita CPF, senha, confirmação e aceite dos termos, e envia os dados à ação de conclusão já existente.
- **Decisões técnicas:** A rota e o contrato de conclusão permanecem os mesmos. A ação no servidor valida os dados, usa a sessão em cookies httpOnly e redireciona para `/assinatura` após concluir. O cadastro comum mantém sua ação própria. O telefone aparece somente na conclusão.
- **Arquivos afetados:** `components/register-page-shell.tsx`, `components/register-form.tsx`, `app/(auth)/register/page.tsx`, `app/onboarding/complete/page.tsx`, este documento.
- **Comportamento esperado:** Ao abrir “Concluir cadastro”, o usuário vê a tela visual de cadastro atual com os dados iniciais preenchidos, pode editá-los e concluir sem passar pelo formulário antigo. Erros de validação e de API aparecem no formulário.
- **Validações:** ESLint dos quatro arquivos alterados, `npx.cmd tsc --noEmit`, `npm.cmd test` (49 arquivos, 337 testes) e `npm.cmd run build` passaram.
- **Limitações:** Fluxo com sessão e API reais ainda não foi testado no navegador.
- **Como demonstrar:** Com uma sessão de onboarding válida, abrir `/onboarding/complete`, conferir dados iniciais, editar um campo, concluir e verificar o acesso a `/assinatura`. Abrir `/register` para conferir que o cadastro comum mantém seus campos e envio.

## 2026-11-23 — Explicação de acesso limitado a municípios

- **Contexto:** A tela `/analitico/municipios` permite escolher o município e consultar indicadores analíticos.
- **Problema:** Quando a API negava a consulta por falta de permissão (HTTP 403), a interface combinava uma mensagem genérica de recorte com um erro vermelho de autorização, sem explicar que contas PERSON/LEAD sem assinatura não podem consultar outros municípios.
- **Solução:** A resposta 403 agora exibe um aviso neutro explicando o limite do acesso atual. Contas em `ONBOARDING` recebem a ação para concluir cadastro; os demais perfis recebem acesso à página de planos. O tratamento de erros de autenticação (401) continua separado, e os erros reais de consulta/serviço mantêm mensagens específicas e botão de nova tentativa.
- **Decisões técnicas:** A interface usa o status HTTP retornado pelo backend como fonte da negativa de acesso; não calcula permissões localmente. A mensagem não chama a negativa de autenticação nem de falha no recorte.
- **Arquivos afetados:** `features/analytics/pages/municipality-detail.tsx` e este documento.
- **Comportamento esperado:** Ao selecionar um município sem permissão, a pessoa entende que o acesso atual é limitado e encontra a próxima ação correspondente ao estado do cadastro.
- **Validações:** `npx.cmd tsc --noEmit`, ESLint em `features/analytics/pages/municipality-detail.tsx` e `git diff --check` passaram. Testes não foram executados.
- **Limitações:** Não foi executado fluxo autenticado com uma conta PERSON/LEAD real nesta alteração.
- **Como demonstrar:** Com conta lead em `ONBOARDING`, provocar uma consulta municipal que retorne 403 e conferir o texto e o botão “Concluir cadastro”. Com conta PERSON sem assinatura, conferir a explicação de acesso inicial e o botão “Conhecer planos”.
