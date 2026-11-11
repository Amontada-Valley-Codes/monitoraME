# Componentes de oportunidades

Os componentes deste diretório compõem as telas do módulo sobre as primitives de `components/ui` (shadcn).

## Estrutura compartilhada

- `OpportunityPage`: superfície raiz das rotas do módulo.
- `OpportunityPageHeader`: título, descrição e ações da página.
- `OpportunityPageContent`: largura e alinhamento padrão do conteúdo.
- `Card` (shadcn): variantes `default`, `surface`, `interactive` e `inset` padronizam bordas, fundos e elevação.
- `OpportunityToolbar`: agrupamento responsivo de filtros e ações.
- `OpportunityDemoControl`: seletor tipado para cenários demonstrativos.
- `OpportunityPagination`: paginação acessível e consistente.
- `OpportunityDemoNotice`: identificação obrigatória dos dados de demonstração.

Novas telas devem compor esses elementos antes de criar outra estrutura. Componentes específicos do domínio permanecem separados quando não possuem pelo menos três usos equivalentes. Preserve tokens semânticos (`border`, `card`, `muted`, `brand`, `success`, `warning`, `destructive`) em vez de escolher cores por tela.
