# Atualizações da branch `CU-1dfwuhm7634_Integrar-acao-Salvar-edital`

## 2026-11-17 — Resolver integração da ação de salvar edital com `develop`

- Contexto: Preparar a ação de salvar edital para integração com a versão atual de `develop`.
- Problema: A branch de origem contém versões antigas dos cards, do detalhe e da sidebar. Mesclá-las integralmente removeria alterações recentes de `develop`; a sidebar também tinha uma opção de visualização “Lista” que não faz parte desta integração.
- Solução: Preservadas as versões de `develop` nos três arquivos e acrescentado o botão de salvar edital apenas ao card e ao detalhe. A sidebar permanece igual a `develop`, sem a opção “Lista”.
- Decisões técnicas: O botão existente recebe o identificador PNCP do edital; a autorização e a persistência continuam sob responsabilidade dos contratos já usados pelo componente.
- Arquivos afetados: `features/editais/edital-card.tsx`, `features/editais/edital-detalhe.tsx`, `features/opportunities/components/opportunity-sidebar.tsx`, `docs/branch-updates/cu-1dfwuhm7634_integrar-acao-salvar-edital.md`.
- Comportamento esperado: A ação de salvar aparece na listagem e no detalhe, enquanto a navegação lateral segue a de `develop` e não oferece visualização em lista para editais salvos.
- Validações executadas: `git diff --check` sem erros; comparação com `develop` confirma que a sidebar está idêntica e que card/detalhe diferem apenas pela integração do botão de salvar.
- Limitações: Não foi executado merge de branches nem validação de build ou lint.
- Como demonstrar: Abrir a listagem de editais e um detalhe; conferir o botão “Salvar edital”. Na área de oportunidades, conferir que a sidebar mantém as opções de `develop` sem “Lista”.

## 2026-11-17 — Exibir ação de salvar como ícone

- Contexto: Ajustar a apresentação da ação nos editais públicos.
- Problema: O botão exibia texto junto ao ícone e um edital arquivado era recusado como duplicado ao tentar salvá-lo novamente.
- Solução: Os botões do card e do detalhe passam a usar somente o ícone de marcador, preservando rótulo acessível, estado pressionado, feedback e carregamento. A investigação localizou a recusa de re-salvamento no caso de uso do Backend, que retorna `created: false` para qualquer registro existente, inclusive arquivado.
- Decisões técnicas: O componente mantém seus rótulos acessíveis e usa `restored: true` na resposta para distinguir a reativação de um edital arquivado da duplicidade idempotente de um edital que já está ativo.
- Arquivos afetados: `features/editais/edital-card.tsx`, `features/editais/edital-detalhe.tsx`, `features/opportunities/opportunities-api.ts`, `features/opportunities/components/save-opportunity-button.tsx`, `docs/branch-updates/cu-1dfwuhm7634_integrar-acao-salvar-edital.md`; no Backend, entidade `CompanyOpportunity`, os casos de uso `SavePncpEditalUseCase` e `SaveOpportunityUseCase`, seus controllers, `PrismaCompanyOpportunitiesRepository` e `docs/api-frontend.md`.
- Comportamento esperado: Nos editais públicos, o clique alterna entre os ícones de salvar e salvo sem texto visível. Ao salvar um edital arquivado, o Backend reativa o registro e o frontend informa que ele foi salvo novamente; um edital ativo continua idempotente.
- Validações executadas: `git diff --check` e validações automatizadas pendentes.
- Limitações: Os testes automatizados e o build não foram executados nesta alteração.
- Como demonstrar: Abrir um card e o detalhe para conferir o botão de ícone. Salvar um edital, removê-lo da carteira e salvá-lo novamente; ele deve reaparecer como ativo sem mensagem de duplicidade.
