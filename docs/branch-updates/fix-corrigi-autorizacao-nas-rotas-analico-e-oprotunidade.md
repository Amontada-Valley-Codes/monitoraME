# Acesso p�blico ao Anal�tico e �s Oportunidades

## 2026-11-10 � Ajustes de acesso e navega��o

- Contexto: visitantes eram enviados a `/login?returnTo=%2Fanalitico`, embora a tela de vis�o geral e a listagem de oportunidades fossem destinadas a consulta p�blica.
- Causa do redirecionamento: `AppShell` carregava o perfil opcional com `apiRequest('/api/accounts/me')`. Esse helper transforma qualquer resposta 401 em redirect para login, inclusive o 401 esperado quando o visitante n�o tem sess�o.
- Solu��o: o carregamento do perfil opcional no shell usa `fetch` e trata 401 como estado de visitante; o link do Anal�tico permite que visitantes abram `/analitico`.
- Escopo: `/analitico` e a listagem `/oportunidades` s�o p�blicas. Gates de cadastro/assinatura nas demais p�ginas anal�ticas permanecem. Detalhes de edital, matching, carteira, perfil, salvos e notifica��es de oportunidades permanecem protegidos.
- APIs e privacidade: nenhuma API do backend ou regra global de autentica��o foi alterada. `/api/accounts/me` continua privada e responde 401 sem sess�o; o frontend passa a tratar esse resultado como visitante nessa consulta opcional. A vis�o geral usa `/api/pipeline/tce/overview`, endpoint p�blico que foi verificado sem cookies. A sidebar de oportunidades s� consulta `/api/opportunities/access` para sess�o autenticada. Endpoints de opera��es e dados da empresa continuam atr�s dos guards existentes.
- Arquivos modificados: `next.config.ts`, `shared/auth/protected-navigation.tsx`, `shared/layout/app-shell.tsx` e este documento.
- Como demonstrar: em janela an�nima, abrir `/analitico`, atualizar; abrir `/oportunidades`, atualizar. Confirmar que `/oportunidades/carteira` continua no fluxo de acesso restrito.

## Valida��es executadas

- `npm.cmd test`: passou � 38 arquivos, 270 testes.
- `npm.cmd run build`: passou ap�s remover uma defini��o duplicada de `redirects` identificada na primeira execu��o.
- Servidor de produ��o local, requisi��es sem cookies: `/analitico` retornou 200 em duas requisi��es consecutivas; `/oportunidades` retornou 200; `/oportunidades/carteira` retornou 307 para o fluxo de lead.
- API sem cookies: `/api/pipeline/tce/overview?data_inicial=2025-01-01&data_final=2025-12-31` retornou 200 com dados do TCE-CE; `/api/accounts/me` retornou 401 sem redirect, conforme esperado para perfil privado.
- `git diff --check`: passou.

## Limita��es da valida��o

- N�o havia credenciais de usu�rio dispon�veis; n�o foi feito teste com sess�o autenticada.
- N�o h� Playwright nem ferramenta de navegador dispon�vel neste ambiente; console do navegador e ciclo visual de hidrata��o n�o foram inspecionados. As requisi��es HTTP repetidas cobrem o acesso direto e o equivalente de recarregar a rota, mas n�o substituem uma inspe��o visual do navegador.
- `next start` exibiu o aviso padr�o de `output: standalone`, mas iniciou e respondeu �s requisi��es usadas nesta valida��o.

## 2026-11-11 � Corrigir redirect indevido na listagem p�blica de Oportunidades

- Contexto: visitante acessando diretamente `/oportunidades` era levado a `/login?returnTo=%2Foportunidades`, embora o proxy e o boundary de acesso j� classificassem a listagem como p�blica.
- Causa exata: cada cart�o da listagem renderiza `SaveOpportunityButton`. O bot�o chamava `useOpportunityAccess()` com a consulta habilitada por padr�o. `/api/opportunities/access` exige sess�o e devolve 401 a visitantes; `apiRequest` interpreta esse 401 como sess�o expirada e redireciona para login.
- Solu��o: `SaveOpportunityButton` consulta o estado de sess�o e s� habilita `useOpportunityAccess` quando o estado � `authenticated`. Visitantes continuam vendo a listagem e os bot�es de salvar indispon�veis; o endpoint de permiss�es e a opera��o de salvar continuam protegidos.
- Depend�ncias de dados: listagem e filtros v�m de `companyDemoFixture`, sem API privada. O shell consulta `/api/session` para distinguir visitante de usu�rio autenticado; para visitante, n�o chama `/api/accounts/me` nem `/api/opportunities/access`. Nenhuma autoriza��o global ou endpoint do backend foi alterado.
- Arquivos afetados nesta corre��o: `features/opportunities/components/save-opportunity-button.tsx` e este documento.
- Testes: `npm.cmd test` passou (38 arquivos, 270 testes); `npm.cmd run build` passou.
- Teste an�nimo em Edge headless/DevTools: a listagem e busca renderizaram em `/oportunidades`; abrir Mais filtros manteve a URL e mostrou controles de filtro; ap�s `Page.reload`, listagem continuou vis�vel na mesma URL. Chamadas da p�gina: `/api/session` retornou 200; n�o houve chamada a `/api/opportunities/access`, navega��o a `/login?returnTo=%2Foportunidades` ou erros no console do navegador.
- Verifica��o adicional sem cookies: `/oportunidades` retornou 200 em duas requisi��es; `/oportunidades/carteira` permaneceu protegida com redirect 307 para o fluxo de lead; chamada direta a `/api/opportunities/access` retornou 401, confirmando que a API privada segue protegida.
- Limita��o: n�o havia credenciais para testar sess�o autenticada real. O comportamento autenticado foi preservado pelo gate condicional, mas n�o foi exercitado com uma conta.
- Como demonstrar: janela an�nima em `/oportunidades`; usar busca/filtros, atualizar a p�gina e confirmar que n�o h� redirect nem chamada de acesso privado. Com sess�o v�lida, o bot�o de salvar volta a consultar permiss�es antes de habilitar a opera��o.
