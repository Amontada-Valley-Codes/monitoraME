# Atualizações da branch `CU-86e3v61u8_Ajustar-perfil-e-feed`

Este documento registra, de forma cumulativa, as mudanças realizadas nesta branch. O objetivo é permitir que desenvolvimento, produto, design e QA compreendam o que foi alterado, por que a alteração foi necessária, como o comportamento funciona e quais validações foram executadas.

## 28 de outubro de 2026 — Histórico de editais salvos no perfil

### Contexto

O perfil empresarial já apresentava dados cadastrais, localização, CNAEs, plano e preferências da empresa. Os editais podiam ser salvos na área de oportunidades, mas o produto não registrava nem apresentava ao usuário quando cada salvamento havia acontecido.

A solicitação foi criar, dentro do perfil, uma seção visual inspirada em uma linha do tempo. Essa seção deveria reunir os editais salvos e informar data e hora de cada ação.

### Problema identificado

Antes desta atualização, `saveOpportunity` armazenava somente a lista atual de editais salvos na chave `monitorame:saved-opportunities` do `localStorage`.

Essa estrutura não era suficiente para formar um histórico porque:

- não armazenava data e hora do salvamento;
- a remoção de um edital da lista eliminava a única referência local ao item;
- o perfil não possuía um componente para consultar essas ações;
- dados antigos ou corrompidos no navegador poderiam causar falhas caso fossem utilizados sem validação.

### Solução implementada

Foi criado um histórico independente da lista atual de salvos. Quando um edital é salvo pela primeira vez, a aplicação passa a registrar uma entrada com:

- identificador único do evento;
- data e hora em formato ISO no campo `saved_at`;
- snapshot tipado da oportunidade no momento do salvamento.

As entradas são persistidas na chave `monitorame:saved-opportunities-history`. Como o histórico possui armazenamento próprio, remover o edital da lista de salvos não remove o registro histórico.

Também foi criado o evento de navegador `monitorame:saved-opportunities-history-change`. Ele permite que a interface do perfil seja atualizada na mesma aba quando ocorrer um novo salvamento, além de observar o evento nativo `storage` para alterações originadas em outra aba.

### Interface adicionada ao perfil

O componente `SavedOpportunitiesHistory` foi incluído ao final do perfil empresarial. Como `ProfileApp` é compartilhado, a seção aparece nas rotas `/perfil` e `/oportunidades/perfil`.

A apresentação segue o sistema visual existente e utiliza uma linha do tempo vertical. Cada registro informa:

- data e hora do salvamento, formatadas no fuso `America/Sao_Paulo`;
- título do edital;
- órgão responsável;
- município e UF;
- modalidade;
- fonte do registro;
- link para os detalhes internos da oportunidade;
- link para a publicação oficial, quando `officialUrl` estiver disponível.

Os registros são agrupados por dia, com os rótulos “Hoje”, “Ontem” ou a data completa. O agrupamento é apenas de apresentação; não recalcula informações oficiais nem altera dados do edital.

### Estado vazio e transparência dos dados

Quando ainda não existem registros, a seção apresenta um estado vazio explicando que a data e a hora aparecerão após o usuário salvar um edital. Também oferece um botão para acessar `/oportunidades`.

A interface informa que o histórico está armazenado neste navegador. Isso é importante porque a implementação atual é demonstrativa e não representa sincronização com backend, conta do usuário ou outros dispositivos.

Editais salvos antes desta implementação não recebem uma data retroativa. A aplicação não inventa um horário para eventos que não foram registrados.

### Segurança e tolerância a dados inválidos

Foi criada a função `parseSavedOpportunityHistory` para validar o conteúdo recuperado do navegador. Entradas são descartadas quando:

- o JSON está malformado;
- o valor armazenado não é uma lista;
- o identificador do evento está ausente;
- `saved_at` não é uma data válida;
- a oportunidade ou seu identificador estão ausentes.

Essa validação evita que um registro manualmente alterado ou corrompido no `localStorage` derrube todo o perfil durante a formatação da data.

### Acessibilidade e responsividade

Foram adotadas as seguintes decisões:

- a seção possui título semântico `h2`;
- os agrupamentos de data usam `h3` e os títulos dos editais usam `h4`;
- a linha do tempo é uma lista ordenada com rótulo acessível;
- data e hora utilizam o elemento `time` com `dateTime` em formato ISO;
- o link oficial possui rótulo acessível específico para cada edital;
- textos secundários usam contraste local reforçado;
- o cabeçalho muda para disposição horizontal em telas maiores;
- ações permanecem acessíveis por teclado e reutilizam os componentes de botão existentes.

### Arquivos afetados

- `features/opportunities/saved-opportunities.ts`
  - adiciona tipo, chave de armazenamento, evento, leitura, validação e gravação do histórico;
- `features/opportunities/saved-opportunities.test.ts`
  - testa descarte de JSON corrompido, entradas incompletas e datas inválidas;
- `features/profile/components/saved-opportunities-history.tsx`
  - novo componente responsável pela linha do tempo, agrupamento, formatação e estado vazio;
- `features/profile/app.tsx`
  - inclui a nova seção no perfil;
- `AGENTS.md`
  - estabelece a documentação cumulativa obrigatória das atualizações de cada branch;
- `docs/branch-updates/CU-86e3v61u8_Ajustar-perfil-e-feed.md`
  - cria este registro técnico e funcional.

### Validações executadas

Foram executados os seguintes comandos:

```text
npm.cmd run lint -- features/profile/app.tsx features/profile/components/saved-opportunities-history.tsx features/opportunities/saved-opportunities.ts features/opportunities/saved-opportunities.test.ts
npx.cmd tsc --noEmit
npm.cmd test -- features/opportunities/saved-opportunities.test.ts
npm.cmd run build
git diff --check
```

Resultados:

- ESLint aprovado nos arquivos alterados;
- TypeScript aprovado em modo `strict`;
- 3 testes do módulo aprovados;
- build de produção do Next.js concluído com sucesso;
- nenhuma inconsistência de whitespace detectada;
- revisão independente de código da interface concluída com disposição final `ship`.

### Limitações conhecidas

- o histórico é local ao navegador e não é sincronizado com backend;
- não há compartilhamento entre dispositivos ou contas;
- limpar os dados do navegador remove o histórico demonstrativo;
- a cobertura automatizada valida parsing e dados corrompidos, mas ainda não possui testes dedicados para persistência em `localStorage`, deduplicação e agrupamento temporal;
- as capturas automatizadas realizadas durante o desenvolvimento ficaram presas no estado de carregamento simulado do perfil e, por isso, não foram consideradas evidência visual válida.

### Como demonstrar

1. Iniciar a aplicação com `npm.cmd run dev`.
2. Acessar `/oportunidades`.
3. Abrir uma oportunidade e selecionar “Salvar Edital”.
4. Acessar `/perfil` ou `/oportunidades/perfil`.
5. Localizar a seção “Histórico de editais salvos”.
6. Confirmar título, órgão, município, modalidade, fonte, data e hora do salvamento.
7. Abrir os detalhes internos ou a publicação oficial quando o link estiver disponível.
8. Remover o edital da lista de salvos e confirmar que o evento permanece no histórico.

### Próximos passos recomendados

- substituir a persistência local por um serviço autenticado quando o contrato de backend estiver disponível;
- definir paginação ou carregamento incremental para históricos extensos;
- adicionar testes de integração para salvamento, deduplicação, eventos entre abas e agrupamento por dia;
- definir política de retenção e privacidade antes de persistir o histórico no backend.

## 28 de outubro de 2026 — Correção da linha do tempo e recuperação dos editais já salvos

### Relato do problema

Após a primeira implementação, a seção não reproduzia com fidelidade suficiente a referência visual. Os eventos apareciam dentro de blocos arredondados, enquanto o comportamento esperado era uma linha vertical contínua com círculos à esquerda e a descrição da ação ocupando todo o espaço restante da linha.

Também foi confirmado um problema funcional: editais que já estavam presentes em `monitorame:saved-opportunities` antes da criação do histórico não apareciam no perfil. O histórico só era escrito quando `saveOpportunity` adicionava um identificador ainda inexistente à lista de salvos. Para um edital já salvo, a função encerrava sem criar o evento histórico.

### Correção do fluxo de dados

Foi adicionada uma reconciliação entre os editais salvos e o histórico. Ao abrir o perfil, `synchronizeSavedOpportunityHistory` consulta tanto a lista simples quanto o pipeline local por meio de `readAllSavedOpportunities`. Cada edital sem evento correspondente recebe uma entrada de recuperação.

A entrada recuperada utiliza `saved_at_source: "recovered"`. A data registrada é o momento em que a aplicação encontrou e recuperou o item, não uma tentativa de inventar o horário original. Na interface, esse caso aparece como “Edital já estava salvo · recuperado em...”. Novos salvamentos usam `saved_at_source: "recorded"` e continuam exibindo o horário real da ação.

A função `reconcileSavedOpportunityHistory`:

- compara os identificadores dos editais com os identificadores já presentes no histórico;
- adiciona apenas os itens ausentes;
- preserva o histórico existente;
- retorna a mesma referência quando não há trabalho a fazer, evitando gravações e eventos desnecessários;
- funciona com itens que estejam na lista simples ou em uma etapa do pipeline local.

### Sincronização do botão de salvar

O botão `SaveOpportunityButton` deixou de iniciar sempre com estado visual “não salvo”. Agora ele observa a chave real `monitorame:saved-opportunities` com `useSyncExternalStore` e reage tanto a mudanças na mesma aba quanto ao evento `storage` de outras abas.

Quando o edital já está salvo, o botão apresenta “Edital salvo” e fica desabilitado. Ao salvar um novo item, a aplicação emite `monitorame:saved-opportunities-change`, atualizando imediatamente todos os botões que observam esse estado.

### Ajuste visual da linha do tempo

Os blocos internos foram removidos. Cada evento agora utiliza duas colunas:

- uma coluna estreita e fixa para o círculo com ícone e para o eixo vertical;
- uma coluna flexível para a ação, o título do edital, o órgão, a localização, a modalidade, a fonte e os links.

O eixo vertical é desenhado entre os círculos e termina no último evento de cada grupo. O conteúdo à direita usa toda a largura disponível e é separado do próximo registro por uma linha neutra discreta, reproduzindo a hierarquia da imagem de referência sem criar cartões aninhados.

O texto principal diferencia claramente os dois casos:

- “Você salvou este edital em...” para registros capturados no momento da ação;
- “Edital já estava salvo · recuperado em...” para itens anteriores à implantação do histórico.

### Arquivos alterados nesta correção

- `features/opportunities/saved-opportunities.ts`
  - adiciona origem do horário, evento de mudança da lista, reconciliação, sincronização e recuperação de salvos antigos;
- `features/opportunities/components/save-opportunity-button.tsx`
  - passa a refletir o estado real do armazenamento e a reagir a mudanças entre componentes e abas;
- `features/profile/components/saved-opportunities-history.tsx`
  - executa a reconciliação ao montar e substitui os blocos por uma linha do tempo de largura integral;
- `features/opportunities/saved-opportunities.test.ts`
  - adiciona cobertura para recuperação de itens ausentes e prevenção de duplicação.

### Validações desta correção

Foram executados:

```text
npm.cmd run lint -- features/opportunities/saved-opportunities.ts features/opportunities/saved-opportunities.test.ts features/opportunities/components/save-opportunity-button.tsx features/profile/components/saved-opportunities-history.tsx
npx.cmd tsc --noEmit
npm.cmd test -- features/opportunities/saved-opportunities.test.ts
git diff --check
```

Resultados até esta etapa:

- ESLint aprovado;
- TypeScript aprovado;
- 4 testes aprovados;
- nenhuma inconsistência de whitespace encontrada.

### Como validar manualmente

1. Salvar um novo edital em `/oportunidades`.
2. Confirmar que o botão muda imediatamente para “Edital salvo”.
3. Abrir `/perfil` ou `/oportunidades/perfil`.
4. Confirmar que o novo evento aparece como “Você salvou este edital em...” com data e hora.
5. Manter um edital na chave antiga de salvos sem entrada correspondente no histórico e recarregar o perfil.
6. Confirmar que ele aparece como item recuperado, sem duplicar os eventos existentes.
7. Verificar que os círculos ficam alinhados à esquerda, conectados pela linha vertical, e que o conteúdo ocupa o restante da largura.

### Endurecimento adicional da persistência

A revisão final identificou que duas gravações independentes no `localStorage` poderiam falhar parcialmente. A camada foi reforçada para que o histórico e a lista sejam gravados antes de qualquer notificação visual. Se a segunda gravação falhar, a aplicação tenta restaurar o histórico anterior e retorna `error`, sem apresentar o edital como salvo. O botão mostra uma mensagem orientando o usuário a tentar novamente.

Também foram adicionadas as seguintes proteções:

- leituras de `localStorage` tratam `SecurityError` e retornam estados seguros;
- a lista legada aceita somente objetos com os campos mínimos usados pela interface;
- valores `null`, objetos incompletos, strings e estruturas de pipeline inválidas são descartados;
- a sincronização não derruba o perfil quando o navegador bloqueia armazenamento;
- eventos são emitidos somente depois de uma persistência bem-sucedida;
- o histórico é ordenado por data antes do agrupamento, impedindo grupos repetidos quando o armazenamento estiver fora de ordem;
- a inscrição do botão foi estabilizada para evitar reinscrições em cada renderização;
- o link oficial passou a usar alvo de toque de 44 pixels.

Após esse endurecimento, a suíte do módulo passou de 4 para 9 testes. Os novos casos cobrem dados legados incompatíveis, gravação conjunta de lista e histórico, emissão de eventos somente após sucesso, rollback quando a segunda gravação falha, sincronização de item legado, bloqueio da sincronização e erro de segurança durante a leitura.

O validador passou a verificar o contrato completo de `Opportunity`: textos obrigatórios, valores numéricos finitos, datas textuais, arrays de motivos e CNAEs, status permitido e URL oficial opcional. Isso impede que um objeto parcial seja aceito como oportunidade válida por outros consumidores, como agenda, calendário e Kanban.

Falhas durante a recuperação de um edital legado agora são propagadas até a interface. O perfil apresenta uma mensagem de erro em vez de confirmar silenciosamente uma sincronização que não foi persistida. O link da publicação oficial também recebeu dimensões explícitas de 44×44 pixels.

### Resultado final das validações

```text
ESLint: aprovado
TypeScript strict: aprovado
Vitest: 9 testes aprovados
Next.js production build: aprovado — 46 páginas geradas
git diff --check: aprovado
```

## 28 de outubro de 2026 — Estado reativo unificado para editais salvos

### Objetivo

Permitir que o usuário salve e remova um edital em qualquer ponto da experiência, mantendo lista, calendário, Kanban, prévias, botões e histórico imediatamente sincronizados. A atualização precisava funcionar na mesma aba e também entre abas abertas no mesmo navegador.

### Problema estrutural anterior

O calendário e o Kanban mantinham estados locais independentes. Cada tela lia o `localStorage` apenas durante a montagem e depois deixava de observar alterações externas.

Além disso, a remoção atualizava primeiro a lista simples e emitia o evento de mudança antes de limpar o pipeline. Nesse intervalo, consumidores que combinavam lista e pipeline ainda encontravam o edital na coluna antiga e podiam mantê-lo visível. O histórico registrava somente salvamentos, sem representar a remoção realizada pelo usuário.

### Fonte reativa única

Foi criado `useSavedOpportunitiesStore`, um hook baseado em `useSyncExternalStore`. Ele observa conjuntamente:

- `monitorame:saved-opportunities`;
- `monitorame:saved-opportunities-pipeline`;
- o evento local `monitorame:saved-opportunities-change`;
- eventos nativos `storage` gerados por outras abas.

O hook fornece a coleção consolidada, o pipeline normalizado e o estado de hidratação. Calendário, Kanban e botões utilizam essa mesma assinatura. Nenhum deles mantém uma cópia desconectada da fonte compartilhada.

### Salvamento transacional

Ao salvar um edital, a aplicação prepara e grava como uma única operação lógica:

1. o evento `saved` no histórico;
2. o edital na lista de salvos;
3. o edital na coluna inicial “Editais salvos” do pipeline.

As notificações reativas são emitidas somente após as três gravações. Se qualquer gravação falhar, os valores anteriores das três chaves são restaurados por uma tentativa de rollback e a interface apresenta uma mensagem de erro.

Como resultado, um novo edital aparece imediatamente:

- no estado do botão;
- no calendário, usando abertura e prazo final;
- na coluna inicial do Kanban;
- no histórico do perfil.

### Remoção transacional

Ao remover um edital, a aplicação localiza o snapshot consolidado e grava:

1. a lista simples sem o edital;
2. todas as colunas do pipeline sem o edital;
3. um evento `removed` no histórico.

Somente após o sucesso a mudança é publicada aos consumidores. Em caso de falha, lista, pipeline e histórico são restaurados. Isso impede que o calendário remova o edital enquanto o Kanban continua mostrando o item, ou vice-versa.

O histórico preserva a sequência completa. Um mesmo edital pode apresentar “salvou”, “removeu” e, se for adicionado novamente, um novo “salvou”. O histórico não é apagado pela remoção porque representa ações anteriores, não apenas o estado atual.

### Controles disponíveis

O antigo botão de salvamento deixou de ser permanentemente desabilitado após a primeira ação. Agora ele funciona como controle reversível:

- “Salvar edital” adiciona e sincroniza;
- “Remover dos salvos” remove e sincroniza.

A remoção está disponível nos detalhes do calendário e também na prévia lateral do Kanban. Mensagens de sucesso informam o impacto sobre calendário e Kanban; falhas oferecem recuperação clara.

### Kanban dinâmico

O Kanban deixou de hidratar um `useState` próprio. Ele recebe o pipeline diretamente da store reativa. Movimentações entre etapas utilizam `writeOpportunityPipeline`, que valida o conteúdo, persiste a nova estrutura e notifica os outros consumidores.

Quando um edital é removido fora do Kanban, a prévia aberta deixa de encontrar o item e fecha naturalmente. Quando um edital é salvo em outra tela ou aba, ele aparece na coluna inicial sem necessidade de recarregar a página.

### Calendário dinâmico

O calendário deixou de copiar os editais para estado local. Seus eventos são derivados da coleção reativa compartilhada. Salvar adiciona os eventos de abertura e prazo; remover elimina ambos imediatamente.

Se o usuário estiver consultando um edital no painel lateral e o item for removido em outro ponto, a seleção e o painel são limpos para evitar a exibição de dados obsoletos.

### Arquivos principais desta atualização

- `features/opportunities/saved-opportunities.ts`
  - concentra operações transacionais, normalização de pipeline, histórico de salvamento/remoção e eventos compartilhados;
- `features/opportunities/use-saved-opportunities-store.ts`
  - adiciona a assinatura reativa única para lista e pipeline;
- `features/opportunities/components/save-opportunity-button.tsx`
  - transforma o botão em controle reversível e reativo;
- `features/opportunities/saved-opportunities-workspace.tsx`
  - conecta calendário e painel lateral à store compartilhada;
- `components/shadcn-studio/kanban/kanban-04.tsx`
  - remove estado isolado e persiste movimentações pela camada central;
- `features/opportunities/components/kanban-opportunity-preview.tsx`
  - adiciona remoção direta na prévia do Kanban;
- `features/profile/components/saved-opportunities-history.tsx`
  - diferencia visualmente eventos de salvamento e remoção;
- `features/opportunities/saved-opportunities.test.ts`
  - cobre persistência, rollback, reconciliação e remoção sincronizada.

### Comportamento esperado para demonstração

1. Manter calendário, Kanban e um detalhe de edital abertos em abas diferentes.
2. Salvar o edital no detalhe.
3. Confirmar que o botão muda para remoção, o calendário recebe os eventos e o Kanban recebe o cartão.
4. Mover o cartão entre etapas e confirmar que a mudança permanece após navegação.
5. Remover o edital pelo detalhe, calendário ou prévia do Kanban.
6. Confirmar que ele desaparece da lista ativa, calendário e todas as colunas do Kanban.
7. Abrir o perfil e confirmar os eventos “salvou” e “removeu” na ordem correta.

### Validações executadas até esta etapa

```text
ESLint dos arquivos afetados: aprovado
TypeScript strict: aprovado
Vitest: 14 testes aprovados
Next.js production build: aprovado — 46 páginas geradas
git diff --check: aprovado, com aviso informativo de normalização LF/CRLF
```

### Concorrência, hidratação e limites do modo demonstrativo

A store mantém o snapshot do servidor vazio e só consulta os dados locais depois da hidratação. Isso evita que o HTML inicial apresente “Salvar edital” enquanto a primeira renderização do navegador já apresenta “Remover dos salvos”. Os controles ficam temporariamente desabilitados até a hidratação terminar.

Foi adicionada a chave `monitorame:saved-opportunities-revision`. Operações capturam a revisão utilizada para montar a alteração e verificam novamente antes de gravar. Quando outra aba altera o estado nesse intervalo, salvar e remover refazem a leitura até três vezes; movimentações do Kanban são recusadas com feedback para não sobrescrever uma revisão mais nova. A revisão também faz parte do snapshot observado pelas telas.

Essa proteção reduz conflitos entre abas, mas o `localStorage` não oferece transações fortes entre vários processos. Uma garantia definitiva contra gravações simultâneas, sincronização entre dispositivos e concorrência de múltiplos membros dependerá do backend autenticado, com versão autoritativa e controle de concorrência. A implementação atual permanece explicitamente demonstrativa e local ao navegador.

Também foram concluídos os seguintes ajustes:

- pipeline legado deduplicado entre etapas;
- prévia do Kanban fechada e seleção invalidada quando o edital desaparece;
- foco restaurado após remoção iniciada pela própria prévia;
- controles compactos ampliados para 44×44 pixels;
- seção renomeada para “Histórico de atividades”, incluindo salvamentos e remoções;
- teste do ciclo salvar → remover → salvar novamente;
- teste de rollback quando a terceira gravação, referente ao pipeline, falha.

O drag do Kanban também passou a carregar a revisão exata do snapshot que originou o movimento. Antes de persistir, `writeOpportunityPipeline` compara essa revisão com a revisão atual. Uma tela desatualizada não pode sobrescrever silenciosamente uma alteração mais recente. Se a gravação do pipeline funcionar, mas a gravação da nova revisão falhar, pipeline e revisão anteriores são restaurados e nenhuma notificação de sucesso é emitida.

Foram adicionados testes específicos para:

- falha ao persistir a revisão depois da gravação do pipeline;
- rollback do pipeline nesse cenário;
- recusa de um drag construído sobre revisão obsoleta.

## 28 de outubro de 2026 — QR Code do link oficial do PNCP

### Objetivo

Facilitar a continuidade entre computador e celular nos detalhes do edital. O usuário continua podendo abrir a publicação oficial diretamente, mas também pode gerar um QR Code com o mesmo endereço para escanear pela câmera do telefone.

### Comportamento implementado

O botão “Acessar edital no PNCP” foi transformado em um grupo de ações composto pelo link oficial e por um botão de QR Code.

No computador:

- ao manter o ponteiro sobre o grupo por 2 segundos, a aplicação abre um popover;
- sair antes dos 2 segundos cancela a geração;
- mover o ponteiro para o popover mantém o conteúdo aberto;
- sair do botão e do popover fecha a prévia após um intervalo curto, evitando fechamento acidental durante a transição.

No celular ou em dispositivos sem hover:

- o usuário pode tocar no botão com ícone de QR Code;
- o link principal continua abrindo a publicação oficial normalmente.

Para navegação por teclado:

- focar o grupo abre a prévia imediatamente;
- o popover não desloca o foco do link;
- `Escape` e interação fora do popover seguem o comportamento acessível do componente Radix;
- link e botão possuem uma descrição oculta explicando o gesto de dois segundos e a alternativa de QR Code.

### QR Code e segurança do destino

O QR Code é gerado com `react-qr-code`, dependência já utilizada pelo checkout. Seu valor é exatamente `opportunity.officialUrl`; nenhum redirecionamento ou URL intermediária é criado pelo MonitoraME.

A mensagem informa que o endereço leva à publicação oficial no PNCP. O recurso não envia proposta, não altera o edital e não substitui a conferência da fonte oficial.

O QR Code é montado somente quando o popover está aberto. Isso evita trabalho desnecessário durante a renderização inicial dos detalhes.

### Arquivos afetados

- `features/opportunities/components/official-link-qr.tsx`
  - novo Client Component responsável pelo atraso de hover, controles de foco/toque, popover e QR Code;
- `features/opportunities/components/opportunity-details.tsx`
  - substitui o link simples pelo novo grupo de acesso oficial.

### Validações executadas

```text
ESLint dos dois componentes: aprovado
TypeScript strict: aprovado
Vitest existente: 14 testes aprovados
Next.js production build: aprovado — 46 páginas geradas
git diff --check: aprovado, com aviso informativo de normalização LF/CRLF em arquivo anterior
```

### Alinhamento dos separadores

Os separadores internos da sidebar apresentavam um acabamento assimétrico: a combinação entre largura total e a margem padrão do componente deixava um recuo apenas na esquerda, enquanto a extremidade direita alcançava a borda lateral. Os três separadores passaram a compensar o padding horizontal do conteúdo e agora ocupam a largura completa de forma simétrica, encostando nas duas bordas.

Arquivo afetado: `features/opportunities/components/opportunity-sidebar.tsx`.

Validações executadas: ESLint aprovado, TypeScript strict aprovado, build de produção aprovado com 46 páginas geradas e `git diff --check` aprovado com o aviso informativo de normalização LF/CRLF em arquivo anterior.

## 28 de outubro de 2026 — Nova listagem de editais compatíveis com filtros laterais

### Contexto e problema

A tela de editais compatíveis dividia a largura entre um painel fixo de perfil e a listagem. Os filtros permaneciam expostos em uma barra extensa, reduzindo o espaço disponível para leitura dos editais e deixando a hierarquia distante da referência fornecida.

### Solução

A tela foi reorganizada para priorizar as recomendações:

- busca por título ou órgão no topo;
- botão de filtros com contador de filtros ativos;
- filtros de compatibilidade mínima, município e modalidade em um painel lateral;
- rodapé do painel com limpeza e confirmação da quantidade de resultados;
- resumo da quantidade de recomendações e do maior score recebido;
- explicação concisa de como o serviço produz as recomendações;
- lista densa de cards separados, ordenada pelo maior score.

Cada card preserva título, órgão, município, modalidade, encerramento, score, confiança, descrição, motivos, CNAEs, salvamento e acesso aos detalhes. Nenhum score, percentual de confiança ou critério de elegibilidade é recalculado no navegador.

### Estados e responsividade

O campo de busca e o acionador do filtro permanecem acessíveis no celular. O Sheet utiliza até 92% da largura da viewport e mantém cabeçalho e rodapé separados do conteúdo rolável. A lista preserva o estado vazio com recuperação por redefinição dos filtros.

### Arquivos afetados

- `features/opportunities/matching-page.tsx`;
- `features/opportunities/components/matching-filters.tsx`;
- `features/opportunities/components/matching-opportunity-card.tsx`.

### Comportamento esperado

Ao acessar `/oportunidades/compativeis`, o usuário pode pesquisar diretamente ou abrir Filtros. Alterações no painel atualizam a lista e a quantidade da ação final. Ao fechar o painel, os editais permanecem ordenados pelo score recebido do serviço.

### Validações executadas até esta etapa

```text
ESLint dos arquivos alterados: aprovado
TypeScript strict: aprovado
Next.js production build: aprovado — 46 páginas geradas
git diff --check: aprovado, com avisos informativos de normalização LF/CRLF
```

### Rolagem independente do conteúdo do perfil

Em telas desktop, o perfil passou a ocupar exatamente a altura disponível abaixo do cabeçalho. A coluna esquerda, que contém a imagem, o resumo da empresa e a navegação entre seções, permanece fixa. Somente a coluna direita com Informações ou Histórico possui rolagem vertical.

Em telas menores, a página mantém a rolagem natural do documento para evitar que o resumo ou os controles sejam cortados. A região rolável recebeu isolamento de overscroll e integração com o comportamento de scroll nativo já usado pelo shell.

Após validação com captura do comportamento real, o bloqueio de overflow externo foi removido porque criava um ancestral que impedia o funcionamento efetivo do posicionamento sticky. A coluna do perfil agora se prende diretamente ao contêiner de rolagem do shell, com 24 pixels de respiro no topo. O conteúdo da direita continua seguindo o scroll, enquanto o card e seu menu permanecem visualmente fixos.

Arquivo afetado: `features/profile/app.tsx`.

Validações executadas: ESLint aprovado, TypeScript strict aprovado, build de produção aprovado com 46 páginas geradas e `git diff --check` aprovado com o aviso informativo de normalização LF/CRLF em arquivo anterior.

Em um refinamento posterior, os separadores deixaram de encostar nas bordas e passaram a usar a margem interna padrão da sidebar. As linhas permanecem centralizadas, com o mesmo pequeno espaço livre nas extremidades esquerda e direita.

O recuo horizontal foi ampliado para que as linhas fiquem visualmente contidas no centro de cada divisão, sem se aproximar das laterais da sidebar. A margem continua idêntica nas duas extremidades.

## 28 de outubro de 2026 — Perfil empresarial com navegação entre informações e histórico

### Contexto

O perfil apresentava todos os cartões cadastrais e o histórico de atividades em uma única coluna longa. A referência visual fornecida propôs uma estrutura mais focada: identidade persistente em um painel lateral, navegação interna e uma área principal dedicada ao conteúdo selecionado.

### Solução

O perfil empresarial foi reorganizado em duas opções:

- **Informações da empresa:** dados cadastrais, localização, CNAEs, acesso, assinatura e preferências;
- **Histórico de atividades:** eventos de salvamento e remoção de editais registrados no navegador.

No desktop, a coluna esquerda utiliza dois cartões independentes. O primeiro apresenta uma capa visual, inicial, nome fantasia, razão social, validação, porte, e-mail, telefone, localização, CNPJ e plano. O segundo reúne as duas opções de navegação. O conteúdo selecionado ocupa um painel amplo à direita. Em telas menores, os cartões passam para o topo e as opções formam uma navegação compacta em duas colunas.

A solução reutiliza os componentes e dados existentes. Nenhuma permissão, regra cadastral ou persistência foi alterada. O histórico continua explicitamente demonstrativo e local ao navegador.

### Acessibilidade

- a navegação utiliza semântica de abas com `tablist`, `tab`, `tabpanel`, `aria-selected`, `aria-controls` e `aria-labelledby`;
- os controles mantêm alvo mínimo de 44 pixels;
- foco visível, estados ativo e hover permanecem distinguíveis;
- a hierarquia de títulos identifica a empresa e a seção ativa;
- textos compactos e rótulos se adaptam à largura móvel.

### Arquivos afetados

- `features/profile/app.tsx`;
- `features/profile/components/profile-section-navigation.tsx`;
- `docs/branch-updates/CU-86e3v61u8_Ajustar-perfil-e-feed.md`.

### Comportamento esperado

Ao abrir `/perfil` ou `/oportunidades/perfil`, a opção Informações da empresa aparece selecionada. O usuário pode alternar para Histórico de atividades sem mudar de rota e retornar aos dados cadastrais preservando os comportamentos existentes de edição.

### Validações executadas até esta etapa

```text
ESLint dos componentes: aprovado
TypeScript strict: aprovado
Next.js production build: aprovado — 46 páginas geradas
git diff --check: aprovado, com aviso informativo de normalização LF/CRLF em arquivo anterior
```

### Como demonstrar

1. Acessar `/perfil` ou `/oportunidades/perfil`.
2. Confirmar o resumo empresarial e a opção Informações da empresa ativa.
3. Abrir Histórico de atividades e confirmar a troca do conteúdo principal.
4. Retornar às informações e testar os controles existentes de CNAEs e municípios.
5. Repetir o fluxo em largura móvel, verificando a navegação compacta.

### Alinhamento dos cartões de informações

Os cartões de informações utilizavam duas colunas independentes. Como cada coluna acumulava as alturas dos próprios cartões, os elementos da segunda linha começavam em posições verticais diferentes.

A composição passou a usar uma única grade de duas linhas pareadas. Dados cadastrais e Acesso e assinatura formam a primeira linha; Localização e CNAEs e Preferências formam a segunda. Em telas largas, os cartões de cada linha também ocupam a mesma altura. Em telas menores, continuam empilhados em uma única coluna.

Arquivo afetado: `features/profile/app.tsx`.

Validações executadas: ESLint aprovado, TypeScript strict aprovado, build de produção aprovado com 46 páginas geradas e `git diff --check` aprovado com o aviso informativo de normalização LF/CRLF em arquivo anterior.

### Retomada após interrupção do ambiente

O desligamento do computador interrompeu a geração dos tipos de desenvolvimento do Next.js e deixou `.next/dev/types/validator.ts` truncado. O artefato gerado foi reconstruído com `npx.cmd next typegen`; nenhum arquivo-fonte precisou ser alterado para essa recuperação.

Depois da reconstrução, foram repetidos com sucesso o ESLint dos arquivos afetados, os 14 testes do módulo, a checagem TypeScript em modo `strict`, o build de produção com 46 páginas e `git diff --check`.

## 28 de outubro de 2026 — Reorganização da navegação lateral

### Contexto e problema

A navegação lateral da área de oportunidades reunia descoberta, recursos de trabalho e inteligência dentro de uma hierarquia que não representava claramente a finalidade de cada opção. Isso dificultava distinguir a entrada pública de descoberta das ferramentas usadas para acompanhar editais e dos indicadores analíticos.

### Solução

A sidebar foi reorganizada em três grupos funcionais:

- **Visão geral:** Encontrar editais;
- **Gestão e inteligência:** Inteligência de mercado;
- **Workspace:** Editais salvos, Editais compatíveis e Minhas oportunidades.

O submenu de Editais salvos continua oferecendo Agenda, Calendário e Kanban. As rotas, o fechamento automático no menu móvel, o modo recolhido e os tooltips foram preservados. O estado visual ativo também foi aplicado à Inteligência de mercado e aos itens do Workspace.

O sino e a central de notificações continuam disponíveis no cabeçalho. A mudança altera apenas a arquitetura de informação da sidebar, sem modificar acesso ou autorizações.

### Arquivo afetado

- `features/opportunities/components/opportunity-sidebar.tsx`

### Comportamento esperado

Ao acessar a área de oportunidades, o usuário encontra imediatamente a busca de editais em Visão geral, os indicadores em Gestão e inteligência e as ferramentas privadas de acompanhamento agrupadas em Workspace. O item correspondente à rota atual permanece destacado.

### Validações

```text
ESLint do componente: aprovado
TypeScript strict: aprovado
Next.js production build: aprovado — 46 páginas geradas
git diff --check: aprovado, com aviso informativo de normalização LF/CRLF em arquivo anterior
```

### Como demonstrar

1. Abrir qualquer rota em `/oportunidades`.
2. Confirmar os três grupos e seus respectivos itens.
3. Abrir Editais salvos e confirmar Agenda, Calendário e Kanban.
4. Navegar por Encontrar editais, Inteligência de mercado, Editais compatíveis e Minhas oportunidades, verificando o destaque da rota ativa.
5. Repetir a navegação com a sidebar recolhida e em largura móvel.

### Refinamento de densidade e rolagem

Após a reorganização, a barra de rolagem nativa permanecia visível no conteúdo da sidebar mesmo quando todos os itens cabiam na altura disponível. Foi adicionada a utility global `scrollbar-none`, aplicada somente ao conteúdo da navegação lateral. Ela oculta a barra visual em Firefox e navegadores WebKit sem remover a rolagem por roda, toque ou teclado, mantendo uma alternativa segura para telas de pouca altura.

O espaçamento vertical interno do conteúdo e dos três grupos foi reduzido, assim como a altura dos rótulos de seção. Os itens clicáveis mantêm a altura anterior e, portanto, preservam seus alvos de interação.

Arquivos afetados neste refinamento:

- `app/globals.css`;
- `features/opportunities/components/opportunity-sidebar.tsx`.

Validações executadas:

```text
ESLint do componente: aprovado
TypeScript strict: aprovado
Next.js production build: aprovado — 46 páginas geradas
git diff --check: aprovado, com aviso informativo de normalização LF/CRLF em arquivo anterior
```

## 28 de outubro de 2026 — Ampliação dos filtros de Editais Compatíveis

### Contexto e análise da implementação

A rota `/oportunidades/compativeis` utiliza `MatchingPage`, dados demonstrativos tipados de `companyDemoFixture` e os componentes `MatchingFilters` e `MatchingOpportunityCard`. Não existe, nesta etapa, hook ou serviço específico para a listagem compatível: o score, a confiança e os motivos já chegam no tipo `Opportunity` e a página apenas apresenta e filtra esse conjunto local.

Os filtros anteriores aceitavam somente um município e uma modalidade por vez e ficavam integralmente dentro de um painel lateral. A filtragem também estava escrita diretamente no componente da página, dificultando validar combinações e limites.

### Solução implementada

Os filtros mais utilizados passaram a ficar visíveis em uma barra responsiva:

- compatibilidade mínima de 70%, 80% ou 90%;
- municípios com busca e seleção múltipla;
- modalidades com busca e seleção múltipla;
- encerramento hoje ou nos próximos 3, 7, 15 ou 30 dias.

O painel lateral “Mais filtros” reúne:

- faixas de valor estimado: até R$ 10 mil, de R$ 10 mil a R$ 50 mil, de R$ 50 mil a R$ 100 mil, de R$ 100 mil a R$ 500 mil e acima de R$ 500 mil;
- situações reais do contrato: aberto, suspenso, encerrado, revogado e cancelado;
- órgão, com busca e seleção múltipla.

As opções são derivadas dos valores realmente presentes no fixture. Filtros ativos aparecem como chips removíveis individualmente. Também existem ações separadas para limpar os filtros adicionais e limpar todos os filtros, preservando o texto da pesquisa quando a limpeza parte da barra.

A situação inicial continua sendo “Aberto”, preservando a listagem anterior. Ao remover todas as seleções de situação, a interface deixa de restringir esse campo. Assim, estados não abertos só entram quando o usuário altera conscientemente o recorte.

### Regras de filtragem

A lógica foi extraída para uma função pura e testável. Seleções dentro da mesma categoria são combinadas com OR; categorias diferentes são combinadas com AND. O score, a confiança, os motivos e os critérios de matching não são recalculados. Depois da filtragem, a ordenação continua sendo feita pelo maior `matchScore` recebido.

O prazo compara `closingDate` com a data atual e exclui datas inválidas ou já vencidas somente quando esse filtro está ativo. As faixas de valor não se sobrepõem nos limites de R$ 10 mil, R$ 50 mil, R$ 100 mil e R$ 500 mil.

### Limitações e decisões

O contrato `Opportunity` não possui data de publicação. `openingDate` não foi reutilizado como se fosse publicação, evitando apresentar um significado incorreto. Por esse motivo, o filtro de publicação não foi implementado. Intervalos personalizados também não foram adicionados nesta etapa: as opções rápidas atendem aos campos confiáveis existentes sem introduzir um seletor ou persistência sem contrato definido.

Todos os dados exibidos continuam marcados como demonstrativos. A substituição futura do fixture por um adaptador de serviço poderá reutilizar a apresentação, desde que o backend forneça os mesmos campos tipados.

### Arquivos afetados

- `features/opportunities/matching-page.tsx` — integra a nova filtragem e disponibiliza valores reais para os seletores;
- `features/opportunities/components/matching-filters.tsx` — cria a barra principal, multisseletores, painel adicional, chips e ações de limpeza;
- `features/opportunities/matching-filtering.ts` — centraliza tipos, estado inicial e regras puras de filtragem;
- `features/opportunities/matching-filtering.test.ts` — cobre combinações, OR/AND, limites, prazo, estados e ordenação;
- `docs/branch-updates/CU-86e3v61u8_Ajustar-perfil-e-feed.md` — registra esta atualização.

### Comportamento esperado e demonstração

1. Acessar `/oportunidades/compativeis` e confirmar que a listagem inicial continua restrita a editais abertos.
2. Selecionar dois municípios ou duas modalidades e confirmar que qualquer uma das opções pode produzir resultados.
3. Combinar município, modalidade, compatibilidade e prazo e conferir a atualização imediata da contagem.
4. Abrir “Mais filtros”, selecionar valor, situação e órgão e confirmar os chips correspondentes.
5. Remover chips individualmente, limpar somente os adicionais e, depois, limpar todos.
6. Criar uma combinação sem resultados e usar a ação do estado vazio para retornar ao padrão.

### Validações executadas até esta etapa

```text
ESLint dos arquivos alterados: aprovado
TypeScript strict: aprovado
Vitest do módulo de filtragem: 5 testes aprovados
Next.js production build: aprovado — 46 páginas geradas
git diff --check: aprovado, com avisos informativos de normalização LF/CRLF em arquivos já existentes
```

Validação visual automatizada não foi executada porque o navegador Playwright não está disponível no ambiente sem instalação adicional.

### Refinamento do formato dos botões de busca e limpeza

Os botões de ação ligados à busca e aos filtros passaram a usar `rounded-md`, aproximando suas bordas do formato mais quadrado adotado nos controles do restante do produto. O ajuste abrange “Buscar editais”, “Mais filtros”, “Limpar adicionais”, “Limpar todos”, “Limpar seleção” e a confirmação da quantidade de editais. Chips continuam arredondados porque representam filtros ativos removíveis, e não ações primárias.

Arquivos afetados: `features/opportunities/components/matching-filters.tsx` e `features/opportunities/components/opportunity-search.tsx`.

### Consolidação dos filtros no painel lateral

Todos os filtros de Editais Compatíveis foram movidos para o mesmo painel lateral. A página mantém somente o campo de pesquisa e o botão “Mais filtros” na mesma linha, evitando que filtros ativos adicionem chips ou novas linhas e desloquem o restante do conteúdo para baixo.

O botão informa apenas a quantidade de categorias ativas, sem repetir os valores escolhidos. Dentro do painel, compatibilidade e prazo utilizam campos select. Municípios, modalidades, valor, situação e órgão utilizam campos expansíveis de seleção múltipla: cada opção é acionada diretamente e o estado selecionado é indicado por uma marca visual, sem checkbox exposto. Campos extensos preservam a busca interna.

A ação “Limpar filtros” redefine todas as categorias, mantendo a pesquisa digitada. O rodapé continua apresentando a quantidade resultante antes do fechamento do painel. A lógica de combinação, o score recebido e a ordenação não foram alterados.

Arquivos afetados neste refinamento:

- `features/opportunities/components/matching-filters.tsx`;
- `features/opportunities/matching-page.tsx`.

Validações executadas até esta etapa: ESLint aprovado, TypeScript strict aprovado e 5 testes de filtragem aprovados.

### Aplicação explícita e organização em duas colunas

As escolhas feitas no painel de filtros passaram a usar um estado temporário separado da listagem. A página só recebe os novos critérios quando o usuário aciona “Ver editais”. Fechar o painel pelo botão de fechamento, clique externo ou tecla `Esc` descarta as alterações ainda não confirmadas. Da mesma forma, “Limpar filtros” prepara o estado vazio no painel, mas a limpeza só afeta os resultados depois da confirmação.

O contador no botão externo continua refletindo somente os filtros efetivamente aplicados. Para aproveitar melhor a largura do painel, Compatibilidade e Prazo foram agrupados em duas colunas quando há espaço; em telas estreitas, os campos retornam automaticamente para uma única coluna.

Arquivos afetados: `features/opportunities/components/matching-filters.tsx` e `features/opportunities/matching-page.tsx`.
