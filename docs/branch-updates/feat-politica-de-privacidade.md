# Atualizacoes da branch feat-politica-de-privacidade

## 2026-11-14 ? Links legais no cadastro

- Contexto: Dar acesso aos documentos legais no aceite do cadastro.
- Problema: Os nomes dos documentos no aceite nao permitiam abrir as respectivas paginas.
- Solucao: Os textos Termos de Uso e Politica de Privacidade nos dois formularios de cadastro agora sao links para `/termos-de-uso` e `/politica-de-privacidade`.
- Decisoes tecnicas: Mantidos o checkbox de aceite e a validacao existentes; somente os textos foram ligados aos destinos.
- Arquivos afetados: `components/register-form.tsx`, `features/auth/components/register-form.tsx`, `docs/branch-updates/feat-politica-de-privacidade.md`.
- Comportamento esperado: Os documentos podem ser abertos pelos links junto ao checkbox.
- Validacoes executadas: ESLint direcionado e `git diff --check`.
- Limitacoes: A rota `/termos-de-uso` ainda nao existe neste checkout; o link aponta para o caminho ja referenciado pela navegacao do produto.
- Como demonstrar: Abrir os formularios de cadastro e selecionar cada link.
