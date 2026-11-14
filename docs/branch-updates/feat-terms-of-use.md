
## 2026-11-14 — Página de Termos de Uso

- Contexto: Disponibilizar os Termos de Uso ligados ao aceite do cadastro em `/termos-de-uso`.
- Problema: O fluxo de cadastro já apontava para a rota, mas não havia uma página correspondente.
- Solução: Criada página legal com o conteúdo fornecido, data da última atualização, sumário de navegação e seções no mesmo padrão visual da Política de Privacidade.
- Decisões técnicas: Mantido o formato do conteúdo da página existente e os links de contato; a observação de revisão antes da publicação foi preservada como nota ao final do documento.
- Arquivos afetados: `app/termos-de-uso/page.tsx`, `app/termos-de-uso/terms.ts`, `docs/branch-updates/feat-terms-of-use.md`.
- Comportamento esperado: A rota `/termos-de-uso` apresenta os termos e permite navegar por suas 15 seções; links de contato abrem o cliente de e-mail e a Política de Privacidade direciona para sua página.
- Validações executadas: Não executadas nesta alteração.
- Limitações: O documento anexado recomenda preencher razão social e dados da empresa responsável e confirmar fluxos de cobrança, cancelamento e reembolso antes da publicação.
- Como demonstrar: Abrir `/termos-de-uso` e usar o sumário para acessar as seções.

## 2026-11-14 — Página de Termos de Uso

- Contexto: Disponibilizar os Termos de Uso ligados ao aceite do cadastro em `/termos-de-uso`.
- Problema: O fluxo de cadastro já apontava para a rota, mas não havia uma página correspondente.
- Solução: Criada página legal com o conteúdo fornecido, data da última atualização, sumário de navegação e seções no mesmo padrão visual da Política de Privacidade.
- Decisões técnicas: Mantido o formato do conteúdo da página existente e os links de contato; a observação de revisão antes da publicação foi preservada como nota ao final do documento.
- Arquivos afetados: `app/termos-de-uso/page.tsx`, `app/termos-de-uso/terms.ts`, `docs/branch-updates/feat-terms-of-use.md`.
- Comportamento esperado: A rota `/termos-de-uso` apresenta os termos e permite navegar por suas 15 seções; links de contato abrem o cliente de e-mail e a Política de Privacidade direciona para sua página.
- Validações executadas: `git diff --check`.
- Limitações: O documento anexado recomenda preencher razão social e dados da empresa responsável e confirmar fluxos de cobrança, cancelamento e reembolso antes da publicação. Lint, TypeScript e build não executados.
- Como demonstrar: Abrir `/termos-de-uso` e usar o sumário para acessar as seções.
## 2026-11-14 — Links para referências públicas nos Termos

- Contexto: Tornar acessíveis as páginas e canais públicos citados no documento.
- Problema: Algumas referências a documentos, contato e fonte oficial apareciam apenas como texto.
- Solução: Linkada a Política de Privacidade, os e-mails de contato e privacidade (mailto) e o PNCP (página oficial em nova aba).
- Decisões técnicas: Foram ligados somente destinos públicos; não há uma página pública dedicada de contato no checkout atual.
- Arquivos afetados: `app/termos-de-uso/page.tsx`, `app/termos-de-uso/terms.ts`, `docs/branch-updates/feat-terms-of-use.md`.
- Comportamento esperado: Os links abrem a Política de Privacidade, o cliente de e-mail ou a fonte oficial do PNCP.
- Validações executadas: `git diff --check` e lint direcionado.
- Limitações: Não há página pública dedicada de contato; o e-mail é o canal público disponível.
- Como demonstrar: Abrir `/termos-de-uso`, seção 6, 11 e 15, e acionar os links.
## 2026-11-14 — Ajuste de tema nos sumários legais

- Contexto: Corrigir a leitura dos sumários de Termos de Uso e Política de Privacidade em tema escuro.
- Problema: Fundo, borda, título e links usavam cores claras fixas, causando contraste inadequado quando o tema mudava.
- Solução: Os dois sumários passaram a usar tokens semânticos do tema para superfície, borda, texto e links; links também receberam foco visível por teclado.
- Decisões técnicas: Reutilizados `bg-card`, `border-border`, `text-foreground`, `text-primary` e `ring` do sistema existente.
- Arquivos afetados: `app/termos-de-uso/page.tsx`, `app/politica-de-privacidade/page.tsx`, `docs/branch-updates/feat-terms-of-use.md`.
- Comportamento esperado: Os sumários acompanham os temas claro e escuro e mantêm contraste e foco perceptível.
- Validações executadas: `git diff --check` e lint direcionado.
- Limitações: Não foi realizada conferência visual em navegador.
- Como demonstrar: Alternar o tema em cada página e verificar painel, título, links e navegação por teclado.
## 2026-11-14 — Página pública de metodologia

- Contexto: Explicar publicamente os critérios gerais dos indicadores e do matching de editais a partir do conteúdo fornecido.
- Problema: Usuários não tinham uma página dedicada para entender fontes, preparação, compatibilidade e limitações das análises.
- Solução: Criada `/metodologia` com o texto anexo, sumário navegável, listas numeradas e marcadores, subtítulos, links para PNCP e canais de contato.
- Decisões técnicas: Conteúdo mantido em módulo tipado; visual alinhado às páginas legais e aos tokens do tema. A página explica critérios de forma geral sem acrescentar fórmulas não fornecidas.
- Arquivos afetados: `app/metodologia/page.tsx`, `app/metodologia/methodology.ts`, `docs/branch-updates/feat-terms-of-use.md`.
- Comportamento esperado: Visitantes podem ler a metodologia, navegar pelas oito seções e abrir referências públicas e contatos.
- Validações executadas: Lint direcionado e `git diff --check`.
- Limitações: Não foi realizada conferência visual em navegador; o documento não define fórmulas exatas por indicador.
- Como demonstrar: Abrir `/metodologia` e usar o sumário para consultar as seções e links.