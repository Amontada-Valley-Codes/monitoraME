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
