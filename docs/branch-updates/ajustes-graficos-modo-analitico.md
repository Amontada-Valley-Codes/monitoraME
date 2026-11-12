# Atualizações da branch `ajustes-graficos-modo-analitico`

## 12 de novembro de 2026 — Ações de início e perfil na sidebar móvel

### Contexto e problema

No celular, a navbar ficava carregada com atalhos de início, perfil, compartilhamento e pesquisa. O pedido foi reservar a barra principal para compartilhar e pesquisar, deixando início e perfil na navegação lateral.

### Solução e decisões técnicas

Até o breakpoint `md`, a navbar oculta os atalhos de início e perfil. A sidebar móvel recebe uma seção “Início” com acesso à página inicial e um link de perfil no rodapé. O destino do perfil usa a configuração do shell ou leva ao login para visitantes. A partir de `md`, início e perfil permanecem na navbar, e os itens extras da sidebar móvel ficam ocultos.

### Arquivos afetados

- `shared/layout/app-shell.tsx`
- `docs/branch-updates/ajustes-graficos-modo-analitico.md`

### Comportamento esperado

Em celular, compartilhar e pesquisar ficam na navbar; início aparece na seção própria da sidebar e perfil no final dela. Em telas maiores, início e perfil voltam à navbar.

### Validações executadas

Nenhuma validação automatizada ou visual foi executada nesta alteração.

### Limitações

O acesso do rodapé móvel é um link direto para o perfil; as opções adicionais do menu de conta continuam no menu de perfil da navbar em telas maiores.

### Como demonstrar

Abrir a visão geral analítica em viewport menor que 768 px, abrir a sidebar e conferir a seção “Início” e o link de perfil no rodapé. Aumentar para 768 px ou mais e verificar os atalhos de início e perfil na navbar.

## 12 de novembro de 2026 — Navbar analítica responsiva em telas estreitas

### Contexto e problema

Em larguras móveis, o cabeçalho flexível quebrava as ações para uma segunda linha sem reservar corretamente o espaço vertical. Os botões podiam ultrapassar a borda inferior da navbar e sobrepor o título do conteúdo.

### Solução e decisões técnicas

Até 767 px, o cabeçalho passa a usar uma grade explícita: controle lateral e breadcrumb na primeira linha; ações de compartilhar, início, busca e perfil na segunda. A altura passa a acompanhar o conteúdo e os controles mantêm espaçamento consistente. O layout desktop permanece igual.

### Arquivos afetados

- `app/globals.css`
- `docs/branch-updates/ajustes-graficos-modo-analitico.md`

### Comportamento esperado

Em telas estreitas, a navbar cresce para conter as duas linhas e o conteúdo começa abaixo dela, sem sobreposição. Ações continuam visíveis e acessíveis.

### Validações executadas

`git diff --check` executado com sucesso. Não foram executados testes automatizados nem verificação visual em navegador.

### Limitações

A confirmação em diferentes larguras de viewport depende de abrir o dashboard no navegador.

### Como demonstrar

Reduzir a largura para menos de 768 px e conferir que breadcrumb e ações ocupam linhas separadas, com o título da página abaixo da navbar.

## 12 de novembro de 2026 — Tabela de elementos de despesas sem legenda duplicada

### Contexto e problema

Na tabela do card “Elementos de despesas”, os nomes da legenda do gráfico apareciam acima e novamente como cabeçalhos de colunas. Além de repetir categorias como “Material de consumo”, a tabela tinha uma coluna por categoria apesar de cada linha conter apenas um valor.

### Solução e decisões técnicas

O `ChartPanel` ganhou rótulos específicos e uma opção para ocultar a legenda na visualização de tabela. No card de despesas, a tabela agora tem as colunas “Elemento de despesa” e “Valor total”; cada categoria, incluindo “Material de consumo”, aparece uma vez como linha. A legenda original continua no modo gráfico, e os registros/valores não foram filtrados.

### Arquivos afetados

- `shared/components/chart-panel.tsx`
- `features/analytics/components/overview-sections.tsx`
- `docs/branch-updates/ajustes-graficos-modo-analitico.md`

### Comportamento esperado

Ao alternar “Elementos de despesas” para tabela, não há legenda duplicada. “Material de consumo” aparece como categoria na linha correspondente e os valores ficam sob “Valor total”.

### Validações executadas

`git diff --check` executado com sucesso. Não foram executados testes automatizados nem verificação visual em navegador.

### Limitações

A confirmação visual depende de abrir o card no navegador e alternar para tabela.

### Como demonstrar

Na visão geral analítica, abrir a tabela do card “Elementos de despesas” e confirmar as duas colunas e a ausência da linha de legenda repetida.

## 12 de novembro de 2026 — Layout da pizza quando a evolução está em tabela

### Contexto e problema

Na visão geral analítica, a tabela de evolução mensal pode ficar ao lado do card de participação por porte. Quando a tabela ocupa a área alta à esquerda, o gráfico de pizza e sua lista de valores permaneciam em uma linha lateral, deixando a composição do card da direita desequilibrada.

### Solução e decisões técnicas

O `ChartPanel` agora pode notificar a troca entre gráfico e tabela. O dashboard acompanha o modo do card de evolução e passa essa condição ao card de distribuição. Nesse estado, a pizza usa layout vertical: centralizada no topo, com os valores listados abaixo. No modo gráfico, o layout original permanece. Os dados, filtros e cálculos não mudam.

### Arquivos afetados

- `shared/components/chart-panel.tsx`
- `features/analytics/components/overview-sections.tsx`
- `features/analytics/components/charts.tsx`
- `features/analytics/pages/dashboard.tsx`
- `app/globals.css`
- `docs/branch-updates/ajustes-graficos-modo-analitico.md`

### Comportamento esperado

Ao selecionar “Ver tabela” no card de evolução, a pizza no card vizinho fica centralizada na parte superior e seus valores aparecem abaixo. Ao voltar para “Ver gráfico”, a disposição horizontal original retorna.

### Validações executadas

`git diff --check` executado com sucesso. Não foram executados testes automatizados nem verificação visual em navegador.

### Limitações

A confirmação visual dos dois estados depende de abrir a visão geral analítica no navegador.

### Como demonstrar

Na visão geral analítica, alternar o card “Evolução do total de compras” para tabela e observar o card de “Participação por porte empresarial”; alternar de volta para conferir a restauração do layout original.
