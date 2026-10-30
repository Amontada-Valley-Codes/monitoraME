# Atualizações da branch `fix-user-flow`

Este arquivo registra alterações desta branch para facilitar revisão e demonstração.

## 30 de outubro de 2026 — Redirecionamento pós-cadastro para escolha de perfil

### Contexto e problema

O diagrama anexado determina que, após criar ou concluir uma conta, a pessoa escolha seu perfil em `/assinatura`. O fluxo atual mandava o cadastro concluído para `/login`; depois do login, o destino padrão era `/analitico`. A conclusão do cadastro iniciado por link também podia usar `returnTo` e pular a escolha de perfil.

### Solução e decisões técnicas

Após criar uma conta, a Server Action autentica com as credenciais informadas e grava os tokens nos cookies `httpOnly`. A tela então navega para `/assinatura`. Se a autenticação imediata falhar, envia para `/login?returnTo=/assinatura`. O login sem destino explícito agora usa `/assinatura`; um `returnTo` interno válido continua respeitado. Após completar os dados do onboarding, o destino é sempre a escolha de perfil, como no diagrama.

Os passos seguintes já seguem o fluxo: perfil Empresa leva ao cadastro e envio de documentos antes do pagamento; perfil Gestor público leva ao pagamento; após retorno do Stripe, a tela consulta a assinatura no backend e só encaminha ao módulo quando recebe a permissão correspondente.

### Arquivos afetados

- `app/(auth)/register/page.tsx` — autentica a conta recém-criada e configura a sessão;
- `components/register-form.tsx` — encaminha a conta autenticada para `/assinatura`, com fallback de login;
- `app/login/page.tsx`, `components/login-form.tsx` e `features/auth/actions/login.action.ts` — alinham o destino padrão do login;
- `app/onboarding/complete/page.tsx` — envia o cadastro concluído à escolha de perfil;
- `docs/branch-updates/fix-user-flow.md` — documenta esta alteração.

### Comportamento esperado

- Cadastro novo: conta criada, login automático, cookies seguros definidos e destino `/assinatura`.
- Login sem `returnTo`: destino `/assinatura`.
- Login com `returnTo` interno validado: destino solicitado mantido.
- Onboarding concluído por link: destino `/assinatura`.
- Empresa: cadastro da empresa e documentos antes da etapa de pagamento.
- Gestor público: pagamento direto.
- Pagamento aprovado: a tela de retorno aguarda a confirmação da assinatura e então libera o módulo correspondente.

### Validações e limitações

ESLint dos seis arquivos de código alterados passou; `npx.cmd tsc --noEmit` passou; `git diff --check` passou. O caminho foi rastreado no código e comparado ao diagrama fornecido. O checkout e os redirects ainda precisam de demonstração autenticada no navegador após o build; nenhuma chamada de pagamento foi feita.

### Como demonstrar

Criar uma conta e conferir que a sessão é iniciada e `/assinatura` é aberta. Concluir cadastro via link e conferir o mesmo destino. Fazer login sem `returnTo` e com um destino interno válido. Na tela de perfil, seguir Empresa até o pagamento e Gestor público até o pagamento; após confirmar um pagamento de teste, conferir que o retorno espera o backend antes de abrir o módulo liberado.

## 30 de outubro de 2026 — Destino administrativo após login

### Contexto e solução

O contrato do login retorna access token e refresh token; o papel do usuário está no claim `role` do access token. A Server Action agora lê esse claim no servidor e envia `ADMIN` diretamente para `/admin`, mesmo quando há um `returnTo` de outra rota. Os demais papéis continuam respeitando um `returnTo` interno válido ou seguem para `/assinatura` quando não há destino explícito.

### Arquivos afetados

- `features/auth/actions/login.action.ts` — decide o destino após login usando o role do access token;
- `docs/branch-updates/fix-user-flow.md` — registra esta extensão do fluxo.

### Comportamento esperado

Login de conta com `role === 'ADMIN'` termina em `/admin`. Outros papéis mantêm o fluxo de assinatura ou seu destino interno validado. A autorização de `/admin` continua protegida pelo gate e pelo backend.

### Validações e limitações

ESLint de `features/auth/actions/login.action.ts`, `npx.cmd tsc --noEmit` e `git diff --check` passaram. Não foram executados testes automatizados nem validação visual. O role é lido do JWT no servidor; nenhum token é exposto ao navegador.

### Como demonstrar

Entrar com uma conta ADMIN e confirmar a navegação para `/admin`. Entrar com uma conta de outro papel sem `returnTo` e confirmar `/assinatura`; repetir com um `returnTo` interno válido e conferir que ele é mantido.

## 30 de outubro de 2026 — Consistência visual das telas de assinatura

### Contexto e problema

As telas de assinatura usavam uma faixa laranja clara em toda a página (`bg-secondary/30`), enquanto o restante do produto usa superfícies azul-acinzentadas. A escolha de perfil também aplicava o laranja às áreas dos ícones, e o cabeçalho usava uma logo desenhada inline em vez de uma marca oficial do diretório público. O preço sempre indicava cobrança mensal mesmo quando o plano informado era anual, e a tela de retorno tinha superfície e cor de estado definidas fora dos componentes e tokens compartilhados.

### Solução e decisões técnicas

A estrutura da assinatura agora usa `bg-background`, bordas e altura de cabeçalho alinhadas às demais áreas autenticadas. A logo vem de `/public/brand`: variante azul para o tema claro e variante branca para o escuro, mantendo a proporção intrínseca dos SVGs. As áreas dos ícones usam uma tonalidade leve da cor primária, sem a faixa laranja. Removi o rótulo repetido acima do título, ajustei o período do preço para refletir o intervalo recebido e padronizei a superfície da tela de retorno com o componente `Card` e a cor semântica `text-warning`.

### Arquivos afetados

- `features/subscriptions/components/subscription-shell.tsx` — superfície, cabeçalho e logo do fluxo;
- `features/subscriptions/components/profile-choice.tsx` — hierarquia visual, ícones e período do preço;
- `features/subscriptions/components/return-page.tsx` — cartão de retorno e cor de estado pendente;
- `docs/branch-updates/fix-user-flow.md` — registro desta alteração.

### Comportamento esperado

As páginas `/assinatura`, pagamento e retorno passam a compartilhar o fundo e a identidade visual do produto. A logo mantém contraste nos temas claro e escuro. A seleção de perfil destaca os módulos com a cor primária; planos anuais exibem `/ano` e planos mensais exibem `/mês`. Estados de retorno usam a superfície e os tokens semânticos compartilhados.

### Validações e limitações

ESLint nos três componentes, `tsc --noEmit`, `git diff --check` e o detector mecânico da skill Impeccable passaram; o detector não apontou itens. A tentativa de captura headless da rota `/assinatura` não produziu um arquivo de imagem, portanto a inspeção visual no navegador não foi concluída. O fluxo autenticado e os estados reais de pagamento dependem de uma sessão e de resposta do backend/Stripe e não foram simulados nesta revisão.

### Como demonstrar

Abrir `/assinatura` nos temas claro e escuro e conferir logo, fundo, título e cartões de perfil. Conferir a periodicidade com planos mensais e anuais. Abrir as telas de pagamento e retorno e comparar superfícies e mensagens de estados pendente, sucesso e erro.

## 30 de outubro de 2026 — Chave pública Stripe no deploy

### Contexto e solução

A tela de pagamento carrega Stripe.js usando `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. O deploy standalone compila o frontend antes de enviar o artefato, então a chave precisa existir no ambiente do job de build; o template do serviço também a fornece no ambiente de execução. A chave configurada é publicável e pertence ao modo de teste (`pk_test_`).

### Arquivos afetados

- `.github/workflows/deploy.yml` — disponibiliza a variável no job de produção durante o build;
- `deploy/systemd/monitorame-web.service.template` — declara a variável no serviço publicado;
- `docs/branch-updates/fix-user-flow.md` — registra o ajuste.

### Comportamento esperado

Nos próximos builds de produção disparados pelo workflow, a tela de pagamento poderá inicializar Stripe.js com a chave de teste configurada. A variável `STRIPE_PUBLISHABLE_KEY` sem prefixo não é lida pelo frontend atual; o contrato utilizado no código é `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.

### Validações e limitações

O código da integração foi conferido em `features/subscriptions/stripe-client.ts` e no workflow standalone. `npm.cmd run build` com a variável definida e `git diff --check` passaram. Deploy remoto e pagamento de teste não foram executados nesta alteração. Por ser `pk_test_`, essa configuração não habilita cobranças reais.

### Como demonstrar

Após publicar esta branch por um workflow de produção, abrir a tela de pagamento e verificar que Stripe Elements carrega sem a mensagem de chave pública ausente. Concluir uma cobrança apenas com cartão de teste do Stripe.

## 30 de outubro de 2026 — Exigir login antes da assinatura

### Contexto e problema

O proxy já interceptava as rotas `/assinatura`, mas visitantes sem sessão eram enviados à landing page e podiam acessar a tela pública de escolha de perfil. O requisito é que todas as etapas da assinatura exijam uma sessão autenticada.

### Solução e decisões técnicas

O proxy agora envia visitantes sem cookie de acesso ou renovação diretamente a `/login`, registrando o caminho completo e a querystring em `returnTo`. Assim, após autenticar, a pessoa retorna à etapa solicitada. O gate continua baseado na presença de cookies `httpOnly`, conforme a sessão existente; a autorização das operações de billing permanece validada no backend.

### Arquivos afetados

- `proxy.ts` — redireciona visitantes de `/assinatura` e subrotas ao login com retorno preservado;
- `docs/branch-updates/fix-user-flow.md` — registra o comportamento e sua demonstração.

### Comportamento esperado

Sem sessão, `/assinatura`, `/assinatura/pagamento` e `/assinatura/retorno` abrem `/login?returnTo=<rota original>` e não mostram as telas de plano ou pagamento. Depois do login, o fluxo retorna à rota solicitada. As demais rotas públicas mantêm seu comportamento atual.

### Validações e limitações

ESLint de `proxy.ts` e `git diff --check` foram executados; a navegação em navegador não foi exercitada nesta alteração. A verificação de cookies no proxy protege o fluxo de interface; endpoints de assinatura continuam responsáveis por validar o token no servidor/backend.

### Como demonstrar

Em janela anônima, abrir `/assinatura` e verificar o redirecionamento ao login com `returnTo=/assinatura`. Repetir com `/assinatura/pagamento?perfil=empresa` e confirmar que caminho e querystring permanecem no retorno. Após login, confirmar a navegação de volta à rota registrada.
