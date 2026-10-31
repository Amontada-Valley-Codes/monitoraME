# Atualizações da branch `fix/menu-do-perfil-visitante`

Este arquivo registra alterações desta branch para facilitar revisão e demonstração.

## 31 de outubro de 2026 — Menu do perfil com "Entrar" para visitantes e rótulos de saída mais claros

### Contexto e problema

No topo do Módulo Analítico, o menu do perfil mostrava as mesmas opções para quem estava logado e para visitantes. Sem sessão, aparecia "Visitante · Acesso público" com "Meu Perfil", "Configurações", "Encerrar sessão atual" e "Encerrar todas as sessões". Não fazia sentido encerrar uma sessão inexistente, e o visitante não encontrava onde entrar na conta. Além disso, "Encerrar todas as sessões" não deixava claro que significa sair da conta em todos os aparelhos.

### Solução e decisões técnicas

- Quando o perfil está no estado `visitor` (sem sessão e sem nome informado pelo layout), o menu mostra apenas:
  - **Entrar**: leva a `/login?returnTo=<tela atual>`; depois do login, a pessoa volta para a tela em que estava (o `returnTo` continua validado pelas regras de `shared/auth/return-to.ts`);
  - **Criar conta**: leva a `/register`.
- Para quem está logado, as opções continuam as mesmas, com rótulos mais claros: "Encerrar sessão atual" virou **"Sair"** e "Encerrar todas as sessões" virou **"Sair de todos os dispositivos"**.
- A confirmação de "Sair de todos os dispositivos" explica o efeito (desconectar este e os outros aparelhos, como celular ou outro computador) e quando usar.
- Nos estados de carregamento ou erro do perfil, o menu mantém as opções de quem está logado, porque a sessão pode existir mesmo sem os dados da conta.
- Mudanças de cores do tema claro testadas nesta branch foram descartadas por decisão da equipe; o estilo do Analítico segue com o responsável pelo design.

### Arquivos afetados

- `shared/layout/app-shell.tsx` — menu do perfil, rótulos e texto da confirmação.

### Comportamento esperado

- Visitante: o menu mostra "Entrar" e "Criar conta"; não aparecem perfil, configurações nem opções de sair.
- "Entrar" retorna à tela de origem depois do login.
- Pessoa logada: "Meu Perfil", "Configurações" (e "Painel Administrativo" para admin), "Sair" e "Sair de todos os dispositivos".

### Validações executadas

- `npx tsc --noEmit`: sem erros.
- `npm run lint`: sem erros.
- Verificação manual no navegador (31/10/2026), feita pela autora: menu de visitante com "Entrar"/"Criar conta", retorno ao Analítico depois do login e menu de pessoa logada com os novos rótulos.

### Limitações

- Não há teste automatizado do componente de topo do Analítico.

### Como demonstrar

1. Sem sessão, abrir `/analitico` e clicar no avatar do canto superior direito: devem aparecer "Entrar" e "Criar conta".
2. Clicar em "Entrar", fazer login e conferir o retorno ao Analítico.
3. Logado, abrir o menu e conferir "Sair" e "Sair de todos os dispositivos", incluindo o texto da confirmação.
