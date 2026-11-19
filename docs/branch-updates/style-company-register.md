# Atualizações da branch `style-company-register`

## 2026-11-19 — Acesso a Oportunidades após pagamento

- **Contexto:** Empresas com cartão CNPJ ainda em análise permanecem em `ONBOARDING`, mesmo após pagar pelo plano de Oportunidades.
- **Problema:** O backend exigia status `ACTIVE` da empresa para acessar o módulo, vinculando o uso à aprovação manual do documento.
- **Solução:** O backend passou a aceitar empresa em `ONBOARDING` ou `ACTIVE` quando há assinatura `ACTIVE` com a funcionalidade Oportunidades. A revogação administrativa também aceita empresa em `ONBOARDING`; ao reverter a revogação, restaura o status anterior sem aprovar o cartão CNPJ. O frontend exibe uma mensagem específica quando o acesso empresarial é revogado.
- **Decisões técnicas:** Pagamento e aprovação documental seguem processos independentes. Empresas `SUSPENDED`, `BLOCKED` ou `INACTIVE` continuam sem acesso; a autorização de cada operação permanece no backend. O bypass temporário de ADMIN em desenvolvimento segue a política existente.
- **Arquivos afetados:** `features/opportunities/access-route.server.ts`, `features/opportunities/components/opportunity-access-gate.tsx`; no backend, `opportunity-access.ts`, entidade `Company`, caso de uso de revogação e testes correspondentes.
- **Comportamento esperado:** Após confirmação da assinatura ativa, o titular acessa Oportunidades mesmo enquanto o cartão CNPJ está em análise. A revogação administrativa bloqueia o acesso e sua reversão restaura o estado de análise documental.
- **Validações:** 31 testes direcionados, build e ESLint dos arquivos alterados do backend passaram. No frontend, 89 testes de Oportunidades, ESLint dos arquivos alterados, TypeScript e build passaram. A execução inicial do backend falhou por erro de sintaxe introduzido na aplicação do patch; o arquivo foi corrigido e os testes passaram. Verificação ponta a ponta ainda pendente.
- **Limitações:** Não foi realizada confirmação de pagamento real nem chamada à API implantada.
- **Como demonstrar:** Criar uma empresa em `ONBOARDING`, ativar sua assinatura de Oportunidades, abrir uma rota restrita do módulo e verificar o acesso. Revogar administrativamente o acesso, recarregar a rota e confirmar a mensagem de revogação; depois reverter a revogação e confirmar que a empresa voltou a `ONBOARDING`.
