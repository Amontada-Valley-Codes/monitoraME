# Atualizações da branch `fix-profile`

## 2026-11-19 — Remoção de links para o perfil no módulo analítico

- **Contexto:** as opções “Meu Perfil” e “Configurações” do menu do usuário do módulo analítico levavam para `/perfil`, uma rota indisponível nesta aplicação.
- **Problema:** o menu apresentava duas ações autenticadas que terminavam no mesmo destino inexistente.
- **Solução:** removidas essas duas opções dos menus desktop e móvel do shell analítico. As opções de tema, login, cadastro, administração e encerramento de sessão foram mantidas.
- **Decisões técnicas:** alteração limitada a `shared/layout/app-shell.tsx`, usado pelo módulo analítico; a navegação própria de `/oportunidades` não foi modificada.
- **Arquivos afetados:** `shared/layout/app-shell.tsx`; `docs/branch-updates/fix-profile.md`.
- **Comportamento esperado:** nenhum item “Meu Perfil” ou “Configurações” no menu do módulo analítico deve navegar para `/perfil`; o menu de `/oportunidades` continua com seu perfil.
- **Validações executadas:** revisão dos trechos do menu e `git diff --check`.
- **Limitações:** não houve inspeção visual no navegador nem execução de lint/build.
- **Como demonstrar:** abrir o módulo analítico em desktop e móvel, abrir o menu do usuário e confirmar a ausência de “Meu Perfil” e “Configurações”; abrir o menu de `/oportunidades` e confirmar que a opção de perfil continua disponível.
