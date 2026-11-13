# Atualizações da branch `CU-86e3y9qcm_Frontend-Consentimento-de-contato-por-email-no-lead`

## 12 de novembro de 2026 — Consentimento de contato por e-mail na captura de lead

### Contexto e problema

A entrega da prévia municipal (#86e3y9qcm) ficou com uma pendência: o cadastro de lead não registrava se a pessoa aceitava ser contatada por e-mail. O backend passou a aceitar esse consentimento no `POST /accounts/onboarding` (PR #89 do backend, campo `emailContactConsent`). Faltava a caixa de seleção nos formulários.

### Solução e decisões técnicas

- **Uma caixa, três formulários:** o checkbox "Aceito receber contatos do MonitoraME por e-mail, como novidades e oportunidades. Opcional." fica no `LeadCaptureFormCard`. Por isso aparece nos três fluxos que usam o card:
  - modal do CTA da landing (`LeadCtaModal`);
  - captura de lead do analítico municipal (`MunicipalityLeadGate`);
  - `/register/onboarding` (`OnboardingForm`).
- **Opcional e desmarcado por padrão:** o envio do link de acesso não depende da caixa. O backend envia o e-mail transacional com ou sem consentimento.
- **Corpo da requisição único:** `shared/auth/lead-form.ts` define `LEAD_FORM_DEFAULTS` e `toOnboardingRequest`. Esse helper monta exatamente `name`, `email`, `phone` (normalizado) e `emailContactConsent` (sempre boolean explícito). Os três formulários usam o mesmo helper, em vez de repetir o espalhamento dos dados com a normalização do telefone.
- **Texto de uso dos dados:** o aviso abaixo do botão dizia que os dados seriam usados "para a comunicação sobre a plataforma". Isso contradizia a caixa opcional. O novo texto é: "Usamos seus dados para enviar o link de acesso. Outros contatos por e-mail só acontecem se você marcar a opção acima."
- **BFF sem mudança:** `app/api/auth/onboarding/route.ts` já repassa o corpo inteiro ao backend.
- **Compatibilidade:** enquanto o PR #89 do backend não chegar à `main`, a API publicada ignora o campo extra (o schema Zod do backend descarta chaves desconhecidas). Assim, o cadastro continua funcionando e o consentimento passa a ser gravado quando o backend for publicado.

### Arquivos afetados

- `shared/auth/lead-form.ts` — tipo dos valores do formulário, valores iniciais e corpo do `POST /accounts/onboarding`;
- `shared/auth/lead-form.test.ts` — testes do corpo da requisição;
- `shared/auth/lead-capture-form-card.tsx` — checkbox de consentimento e novo texto de uso dos dados;
- `shared/auth/lead-cta-modal.tsx` e `shared/auth/municipality-lead-gate.tsx` — campo no schema e envio pelo helper;
- `features/auth/components/onboarding-form.tsx`, `app/(auth)/register/onboarding/page.tsx` e `features/auth/services/auth.service.ts` — mesmo campo no fluxo de `/register/onboarding`;
- `docs/branch-updates/CU-86e3y9qcm_Frontend-Consentimento-de-contato-por-email-no-lead.md` — este registro.

### Comportamento esperado

1. O formulário de lead mostra a caixa de consentimento desmarcada, abaixo de telefone e e-mail.
2. Sem marcar, o cadastro envia `emailContactConsent: false` e o link de acesso chega normalmente.
3. Marcando, envia `emailContactConsent: true` e o backend grava a data do aceite. O admin vê essa data em `GET /admin/leads`.
4. Reenviar o link com a caixa marcada registra o aceite em um cadastro já existente. Desmarcar não revoga um aceite anterior; essa regra fica no backend.

### Validações executadas

- `npx vitest run`: 36 arquivos e 262 testes passaram, incluindo os 4 novos de `lead-form.test.ts`;
- `npx tsc --noEmit -p .`: sem erros;
- `npx eslint` nos arquivos alterados: sem erros;
- `next dev`: `/register/onboarding` respondeu 200 com a caixa de consentimento e o novo aviso.

### Limitações e pendências

- O envio real não foi exercitado contra a API publicada, para não criar um lead nem disparar e-mail no ambiente de deploy. Conferir manualmente após a publicação do backend.
- Fora do escopo, não alterados: acentos corrompidos em `municipality-lead-gate.tsx` ("est? a caminho"); nome com mínimo de 1 caractere no front e 3 no backend.

### Como demonstrar

Rode `npm run dev` e abra `http://localhost:3000/register/onboarding`, ou, em janela anônima, clique em "Ver todos os gráficos" na prévia municipal da landing. A caixa aparece abaixo dos campos de telefone e e-mail.
