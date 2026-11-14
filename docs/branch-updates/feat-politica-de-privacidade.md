# Atualiza??es da branch feat-politica-de-privacidade

## 2026-11-14 ? P?gina de Pol?tica de Privacidade

- **Contexto:** Publicar a pol?tica fornecida para consulta p?blica em uma rota pr?pria.
- **Problema:** O documento ainda n?o tinha uma p?gina dedicada, separada da landing page.
- **Solu??o:** Criada a rota `/politica-de-privacidade`, com cabe?alho legal, data de atualiza??o, sum?rio de ?ncoras, texto integral e layout responsivo baseado na imagem de refer?ncia. O rodap? da landing agora inclui o link para a pol?tica e o e-mail de contato como link `mailto:`.
- **Decis?es t?cnicas:** Server Component do App Router e conte?do textual tipado; sem API, autentica??o ou estado de cliente. A rota utiliza o layout raiz global sem renderizar os componentes da landing.
- **Arquivos afetados:** `app/politica-de-privacidade/page.tsx`, `app/politica-de-privacidade/policy.md`, `app/politica-de-privacidade/policy.ts`, `components/landing/content.ts`, `docs/branch-updates/feat-politica-de-privacidade.md`.
- **Comportamento esperado:** A p?gina abre diretamente na rota informada; o sum?rio navega para as 15 se??es; Voltar leva ? p?gina inicial; a leitura adapta-se a telas estreitas. No rodap? da landing, o link abre a pol?tica e o endere?o de contato abre o aplicativo de e-mail configurado.
- **Valida??es executadas:** Lint direcionado da p?gina e do conte?do da landing passou; `git diff --check` passou; conferidos os 15 t?tulos e os dois e-mails do texto fornecido; documenta??o local do Next.js 16 consultada. `npx.cmd tsc --noEmit` n?o concluiu por erros preexistentes em `.next/types/validator.ts` relativos ? rota ausente `/perfil`.
- **Limita??es:** N?o foi feita valida??o visual em navegador nem revis?o jur?dica do conte?do.
- **Como demonstrar:** Executar `npm.cmd run dev`, abrir `http://localhost:3000/politica-de-privacidade`, testar as ?ncoras e conferir o layout em tela m?vel. Na landing, verificar no rodap? os links da pol?tica e do e-mail.

## 2026-11-14 ? Formata??o sem?ntica da pol?tica

- **Contexto:** Ajustar a p?gina ap?s revis?o de apresenta??o e estrutura do conte?do.
- **Problema:** A pol?tica dependia de um CSS dedicado e a renderiza??o n?o separava corretamente todas as se??es do texto original.
- **Solu??o:** Removido o CSS exclusivo; a p?gina usa utilit?rios Tailwind. O parser agora l? os t?tulos originais, apresenta a introdu??o, as se??es numeradas, subt?tulos, par?grafos e listas em elementos HTML sem?nticos separados.
- **Decis?es t?cnicas:** Preservar o conte?do original e corrigir a extra??o por limites dos t?tulos `## N.`, mantendo se??es internas `###` dentro da se??o correspondente.
- **Arquivos afetados:** `app/politica-de-privacidade/page.tsx`, remo??o de `app/politica-de-privacidade/privacy-policy.css`, `docs/branch-updates/feat-politica-de-privacidade.md`.
- **Comportamento esperado:** Texto leg?vel em blocos sem?nticos, sum?rio naveg?vel, hierarquia visual clara e layout responsivo sem CSS espec?fico da rota.
- **Valida??es executadas:** ESLint direcionado passou e `git diff --check` passou. `npx.cmd tsc --noEmit` reportou os mesmos erros preexistentes em `.next/types/validator.ts` relativos ? rota ausente `/perfil`; nenhum erro apontado na p?gina.
- **Limita??es:** A revis?o visual em navegador ainda n?o foi feita.
- **Como demonstrar:** Abrir `/politica-de-privacidade`, navegar pelo sum?rio e conferir par?grafos, listas e subt?tulos.

## 2026-11-14 ? Links de e-mail na se??o de contato

- **Contexto:** Facilitar o contato a partir da se??o 13 da pol?tica.
- **Problema:** Os endere?os apareciam como texto sem a??o direta de e-mail.
- **Solu??o:** Os endere?os `privacidade@monitorame.tech` e `contato@monitorame.tech` agora s?o renderizados como links `mailto:`.
- **Decis?es t?cnicas:** O renderizador inline reconhece somente esses dois endere?os oficiais do documento e os transforma em ?ncoras acess?veis.
- **Arquivos afetados:** `app/politica-de-privacidade/page.tsx`, `docs/branch-updates/feat-politica-de-privacidade.md`.
- **Comportamento esperado:** Ao selecionar qualquer endere?o na se??o 13, o navegador abre o aplicativo de e-mail configurado com o destinat?rio preenchido.
- **Valida??es executadas:** ESLint direcionado e `git diff --check`.
- **Limita??es:** A abertura do aplicativo de e-mail depende da configura??o do dispositivo do usu?rio.
- **Como demonstrar:** Abrir `/politica-de-privacidade` e selecionar os dois endere?os na se??o 13.

## 2026-11-14 ? Cores dos t?tulos compat?veis com tema escuro

- **Contexto:** Corrigir a leitura dos t?tulos da pol?tica com o tema escuro ativo.
- **Problema:** T?tulo principal e t?tulos das se??es usavam cores slate fixas e permaneciam escuros no tema escuro.
- **Solu??o:** T?tulos, subt?tulos e fundo principal agora usam tokens sem?nticos Tailwind (`text-foreground` e `bg-background`).
- **Decis?es t?cnicas:** Reutilizar as vari?veis de tema existentes para manter contraste nos temas claro e escuro.
- **Arquivos afetados:** `app/politica-de-privacidade/page.tsx`, `docs/branch-updates/feat-politica-de-privacidade.md`.
- **Comportamento esperado:** Cabe?alhos permanecem leg?veis e claros no tema escuro; no tema claro mant?m a cor de texto padr?o da plataforma.
- **Valida??es executadas:** ESLint direcionado e `git diff --check`.
- **Limita??es:** N?o houve confer?ncia visual em navegador.
- **Como demonstrar:** Abrir `/politica-de-privacidade` e alternar entre os temas claro e escuro.
