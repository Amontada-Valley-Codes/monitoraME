# Atualizações da branch `style/legenda-participacao-por-porte`

Este arquivo registra alterações desta branch para facilitar revisão e demonstração.

## 31 de outubro de 2026 — Legenda do gráfico "Participação por porte empresarial" sem sobreposição

### Contexto e problema

Na Visão geral do Módulo Analítico, a legenda do gráfico de rosca "Participação por porte empresarial" mostrava cada porte ("Microempresa", "Outros portes", "Não identificado") ao lado da porcentagem e do valor em reais. Em larguras menores, o nome e os números se sobrepunham. Uma regra de CSS do painel permitia que o nome encolhesse até zero, então, ao corrigir a sobreposição, as palavras passavam a ser cortadas no meio ("Microempre / sa"). Além disso, a porcentagem, o valor em reais e o item seguinte ficavam muito próximos na vertical, o que dificultava a leitura.

### Solução e decisões técnicas

- Cada item da legenda passou a usar `flex-wrap`: o nome fica à esquerda e o bloco de números à direita (`ml-auto`). Quando não há largura suficiente, o bloco de números desce para a linha de baixo, ainda alinhado à direita, em vez de se sobrepor ao nome.
- O nome só quebra entre palavras. A regra do painel em `globals.css` deixou de usar `min-width: 0` e passou a `min-width: min-content`, que impede o nome de ficar mais estreito que a palavra mais longa.
- O espaçamento vertical aumentou entre a porcentagem e o valor em reais (`mt-1`), entre os itens da legenda (`space-y-2`, ou `gap-2` quando a legenda ocupa a altura toda) e dentro de cada item (`py-2`, `gap-y-1`).
- O componente `DonutChart` é compartilhado. Os demais usos herdam a mesma legenda sem sobreposição; a regra de `min-content` vale só para o painel da Visão geral.

### Arquivos afetados

- `features/analytics/components/charts.tsx` — disposição e espaçamento da legenda do `DonutChart`;
- `app/globals.css` — regra do painel `.analytics-overview-donut` que permitia cortar palavras.

### Comportamento esperado

- Nome e números nunca se sobrepõem.
- Nenhuma palavra é cortada no meio; nomes compostos quebram apenas entre palavras ("Não / identificado").
- Em larguras estreitas, os números descem para baixo do nome, alinhados à direita.
- Porcentagem, valor em reais e o item seguinte ficam visualmente separados.

### Validações executadas

- `npx tsc --noEmit`: sem erros (depois de `npm install`, necessário para a dependência `react-phone-number-input` adicionada na `develop` pelo modal de lead).
- `npm run lint`: sem erros.
- `npx vitest run`: 227 testes passando; não há testes de componente para o gráfico no projeto.
- `npm run build`: aprovado.
- Verificação visual no navegador (31/10/2026), feita pela autora: legenda sem sobreposição e palavras inteiras. O espaçamento vertical final foi ajustado depois dessa conferência.

### Limitações

- O espaçamento foi conferido na Visão geral; outros painéis que usam o `DonutChart` não foram revistos um a um.

### Como demonstrar

1. Abrir `/analitico` e localizar o painel "Participação por porte empresarial".
2. Estreitar a janela do navegador e conferir que nomes e números não se sobrepõem, que as palavras ficam inteiras e que os números descem para a linha de baixo quando falta espaço.
3. Conferir nos temas claro e escuro.
