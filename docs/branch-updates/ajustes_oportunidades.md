# Atualizações da branch `ajustes_oportunidades`

## 2026-11-18 — Alinhamento e responsividade do rodapé da landing page

- **Contexto:** a página inicial `/` usa `components/landing/landing.tsx`, cujo rodapé contém a marca e quatro grupos: Plataforma, Conheça, Contato e Acessar.
- **Problema:** o rodapé tinha deslocamentos verticais artificiais, e o posicionamento especial de “Acessar” impedia que logo e grupos começassem alinhados.
- **Solução:** a logo ocupa a primeira coluna e todos os grupos, incluindo “Acessar”, são renderizados em seguida na ordem já definida em `content.ts`. No desktop, os cinco itens começam no mesmo alinhamento vertical; no breakpoint existente de tablet, a grade usa duas colunas; no mobile, usa uma coluna.
- **Decisões técnicas:** removido o posicionamento especial de “Acessar” em `components/landing/landing.tsx`. Em `app/landing/landing.css`, a grade usa colunas com `minmax(0, 1fr)`, itens com `min-width: 0` e links limitados à largura disponível para preservar o layout com textos longos. Conferido que `sm:-mt-6` não está presente na estrutura atual.
- **Arquivos afetados:** `components/landing/landing.tsx`, `app/landing/landing.css` e este registro.
- **Comportamento esperado:** logo e grupos ficam alinhados no topo em desktop; tablet usa duas colunas sem sobreposição; mobile apresenta logo no topo e cada grupo abaixo em uma coluna legível.
- **Validações executadas:** `npm.cmd run lint -- components/landing/landing.tsx` passou sem erros; `git diff --check` passou.
- **Limitações:** não foi feita verificação visual no navegador nesta alteração.
- **Como demonstrar:** abrir `/` em desktop e conferir o alinhamento horizontal da logo com todos os grupos; reduzir a largura aos breakpoints de tablet e mobile para conferir a reorganização das colunas.


## 2026-11-18 — Máscara de CPF nos formulários

- **Contexto:** a busca global encontrou campos editáveis de CPF nos dois formulários de criação de conta, no formulário de conclusão do onboarding (que reutiliza o formulário de autenticação), no CPF do representante legal e na criação administrativa de contas. Os demais usos encontrados são dados de fornecedores, contratos, validações e navegação, não campos de entrada.
- **Problema:** os campos aceitavam CPF sem formatação durante a digitação. Já existiam utilitários genéricos para remover máscara e formatar CNPJ/telefone, mas nenhum formatador de CPF reutilizável ou biblioteca de máscara.
- **Solução:** criada máscara compartilhada `000.000.000-00`, que filtra caracteres não numéricos, limita a 11 dígitos, aceita colagem com/sem pontuação e mantém o cursor junto aos dígitos durante edições. Todos os campos de entrada identificados usam o mesmo componente. Os valores são normalizados para 11 dígitos antes de ações/API ou armazenamento do cadastro de empresa.
- **Decisões técnicas:** `shared/lib/cpf.ts` centraliza formatação e normalização; `components/cpf-input.tsx` aplica a máscara durante edição e preserva o componente visual `Input`. Regras de validação existentes não foram alteradas. Dados de CPF em listagens e detalhes analíticos não são mascarados como campos de entrada.
- **Arquivos afetados:** `shared/lib/cpf.ts`, `components/cpf-input.tsx`, `components/register-form.tsx`, `features/auth/components/register-form.tsx`, `features/company-access/company-review-form.tsx`, `features/admin/accounts/admin-accounts-page.tsx` e este registro.
- **Comportamento esperado:** digitação ou colagem nos campos de CPF exibe a máscara brasileira, rejeita letras/símbolos e aceita apagar/editar; os dados encaminhados nos fluxos de criação permanecem numéricos.
- **Validações executadas:** lint dos cinco componentes envolvidos passou; `git diff --check` passou. `npx.cmd tsc --noEmit` continua bloqueado por erros existentes em `.next/types/validator.ts` (referências a `app/perfil/page.js` e `app/teste/page.js` ausentes) e por `html-to-image` não resolvido em `shared/components/copy-chart-button.tsx`; não houve erros nos arquivos desta alteração.
- **Limitações:** a tela não faz validação adicional além das regras já existentes em cada formulário.
- **Como demonstrar:** abrir cadastro de conta, conclusão do onboarding, revisão do representante da empresa e criação de conta administrativa; digitar/colar CPF com e sem pontuação, editar dígitos no meio e confirmar que o valor enviado usa somente números.


## 2026-11-18 — Rolagem restrita à navegação da sidebar de oportunidades

- **Contexto:** a sidebar de oportunidades organiza um cabeçalho com marca, uma ação de busca rápida, os grupos de navegação e um rodapé de conta.
- **Problema:** a ação de busca rápida estava dentro de `SidebarContent`, o container rolável dos grupos de navegação, então desaparecia ao rolar a lista.
- **Solução:** a busca foi movida para um bloco fixo entre `SidebarHeader` e `SidebarContent`. O cabeçalho e o rodapé não encolhem; o container da lista usa o espaço restante com `min-height: 0`, `flex: 1` e `overflow-y: auto`.
- **Decisões técnicas:** mantida a estrutura flex vertical já fornecida por `Sidebar`; a área rolável continua usando os atributos `data-native-scroll` e `data-lenis-prevent`. Nenhum overflow de rolagem foi aplicado à sidebar inteira.
- **Arquivos afetados:** `features/opportunities/components/opportunity-sidebar.tsx` e este registro.
- **Comportamento esperado:** logo/cabeçalho, busca e rodapé ficam fixos; somente os grupos de navegação rolam, tanto no desktop como no painel móvel.
- **Validações executadas:** `npm.cmd run lint -- features/opportunities/components/opportunity-sidebar.tsx` passou sem erros ou avisos; `git diff --check` passou.
- **Limitações:** não foi feita verificação visual no navegador nesta alteração.
- **Como demonstrar:** abrir a navegação de oportunidades com uma lista longa e rolar dentro dela; confirmar que os links se movem enquanto marca, busca rápida e controles de conta permanecem no lugar, inclusive no menu móvel.


## 2026-11-18 — Correção global da paleta entre temas

- **Contexto:** a auditoria percorreu os tokens globais, o provedor de tema, os componentes-base e as classes de cor em `app`, `components` e `features`, além do design system documentado.
- **Problema:** no tema escuro, `--primary` e `--ring` eram cinzas, apesar da identidade azul do MonitoraME. As telas ainda contêm classes Tailwind fixas de azul, índigo, verde, âmbar e vermelho; o bridge escuro global adaptava somente `slate-*`, então links, ícones, alertas, botões e superfícies dessas classes podiam permanecer com cores de tema claro.
- **Solução:** os tokens primários escuros e seus contrastes foram alinhados ao acento selecionado; as variantes de acento escuro usam valores claros adequados para foreground e foco. O bridge global agora traduz as classes legadas encontradas para tokens de marca, sucesso, aviso, erro, superfície, borda e foco. A paleta clara permanece intacta.
- **Decisões técnicas:** correção concentrada em `shared/styles/tokens.css`, `app/globals.css` e nos tokens locais de `app/landing/landing.css`, sem converter ícones indiscriminadamente ou alterar estrutura e comportamento das telas. Removida uma redefinição duplicada do acento azul escuro em `app/globals.css`, para manter os tokens como fonte única. As classes de status continuam separadas por significado. As superfícies escuras próprias da landing foram preservadas, e suas cores primárias agora acompanham o acento global no tema escuro.
- **Arquivos afetados:** `shared/styles/tokens.css`, `app/globals.css`, `app/landing/landing.css` e este registro.
- **Comportamento esperado:** textos, ícones de ação, estados de sucesso/aviso/erro, controles e superfícies derivados das classes legadas acompanham o tema escuro e a cor de acento ativa; o tema claro preserva a paleta atual.
- **Validações executadas:** os pares primário/foreground dos nove acentos escuros medidos ficam entre 5.63:1 e 10.27:1; a rota local `/` respondeu HTTP 200 após a compilação do Next; `npm.cmd run lint` passou sem erros (3 avisos preexistentes em arquivos não relacionados); `git diff --check` passou.
- **Limitações:** a inspeção visual direta no navegador não foi possível: `playwright-cli` tentou criar sessão em `%LOCALAPPDATA%\\ms-playwright`, fora da área gravável. O carregador de contexto Impeccable também não encontrou o engine em cache. A verificação baseou-se no código, nos tokens calculados e na resposta da compilação local.
- **Como demonstrar:** alternar entre tema claro/escuro e os acentos no menu de aparência; conferir botões e indicadores de marca, textos de navegação, estados verde/âmbar/vermelho e fundos de alertas em cadastro de empresa, menu superior e buscas salvas.


## 2026-11-18 — Refinamento da busca rápida e busca por voz

- **Contexto:** a navegação de oportunidades inclui uma busca rápida acessível pelo atalho Ctrl/Cmd+K, com pesquisa textual e reconhecimento de voz do navegador.
- **Problema:** a janela alterava tamanho, posição e sobreposição quando começava a escuta; na busca por voz, estados de pausa e erro fechavam o painel sem uma ação clara. A transcrição e a sugestão também podiam alterar a distribuição vertical, e o campo de pesquisa anulava sua borda e foco arredondados.
- **Solução:** a janela mantém dimensões responsivas estáveis nos dois modos, a lista textual ocupa o espaço com rolagem interna e o campo recebe borda e foco visíveis. O painel de voz permanece aberto após parar ou ocorrer erro, mostra estado e mensagem acessíveis e oferece retentativa ou retorno à busca. Áreas da transcrição, sugestão e status têm espaço reservado; em telas estreitas o conteúdo central pode rolar.
- **Decisões técnicas:** a lógica existente de reconhecimento e suas mensagens foi preservada; o estado visual do painel de voz foi separado do estado `listening`. O `aria-describedby` da mensagem de erro agora referencia o campo visível. Ajustes focados nos componentes de busca e na exceção global de foco para controles dentro do InputGroup.
- **Arquivos afetados:** `features/opportunities/components/opportunity-sidebar.tsx`, `components/shadcn-studio/input/input-38.tsx`, `app/globals.css` e este registro.
- **Comportamento esperado:** alternar entre busca textual e painel de voz não desloca a janela; erro e pausa não encerram o diálogo; o usuário pode tentar novamente ou voltar à pesquisa, e layouts estreitos mantêm os controles acessíveis.
- **Validações executadas:** `npm.cmd run lint -- features/opportunities/components/opportunity-sidebar.tsx components/shadcn-studio/input/input-38.tsx` passou sem erros ou avisos; `git diff --check` passou. Na execução inicial, o build apontou que `html-to-image` não estava em `node_modules`; após restaurar a dependência que já estava declarada e fixada nos lockfiles, `npm.cmd run build` passou, incluindo TypeScript e geração das rotas.
- **Limitações:** a experiência ainda não foi validada por interação real no navegador. Os estados do reconhecimento dependem da disponibilidade e permissões do Web Speech API no navegador.
- **Como demonstrar:** em `/oportunidades`, abrir a busca pelo ícone ou Ctrl/Cmd+K; comparar busca e modo voz; conceder ou negar acesso ao microfone, interromper a gravação e conferir as ações de retentativa/retorno; repetir com viewport móvel.


## 2026-11-18 — Restauração local de dependência de exportação de gráficos

- **Contexto:** o build de produção parava ao resolver o import de `html-to-image` em `shared/components/copy-chart-button.tsx`.
- **Problema:** `html-to-image@1.11.13` já constava em `package.json`, `package-lock.json` e `bun.lock`, mas não existia na instalação local em `node_modules`.
- **Solução:** restaurada a dependência na instalação local a partir do registro npm, sem alterar manifesto ou lockfiles.
- **Decisões técnicas:** usada a versão exata já registrada nos arquivos de dependências; a instalação foi feita sem salvar alterações no manifesto. Não foi necessário alterar o botão de exportação nem contornar seu import.
- **Arquivos afetados:** instalação local ignorada pelo Git em `node_modules`; nenhum arquivo versionado de dependências foi alterado. Este registro foi atualizado.
- **Comportamento esperado:** o bundler resolve `html-to-image` e inclui os recursos existentes de copiar/baixar imagens de gráficos.
- **Validações executadas:** confirmada a presença de `node_modules/html-to-image`; `npm.cmd run build` passou (compilação, TypeScript e geração das 77 páginas); após a instalação, o servidor Next.js antigo ainda apresentava o runtime error, então o processo local da porta 3000 foi reiniciado. A raiz e `/analitico/territorio` responderam HTTP 200 depois do reinício; `package.json`, `package-lock.json` e `bun.lock` permaneceram sem alterações.
- **Limitações:** em outro checkout ou após uma instalação incompleta, a dependência deve ser restaurada pelo gerenciador de pacotes do projeto, conforme o lockfile. Um servidor de desenvolvimento que já estava aberto também precisa ser reiniciado depois que o módulo ausente é instalado.
- **Como demonstrar:** executar `npm install`/`npm ci` conforme o fluxo habitual e `npm run build`; usar as ações de exportação de imagem nos painéis de gráfico.


## 2026-11-18 — Correção do layout do detalhe do edital e da busca por voz

- **Contexto:** a rota real aberta por “Ver detalhes” é `/oportunidades/edital/[identificador]` e é renderizada por `features/editais/edital-detalhe.tsx`. A busca rápida por voz fica no diálogo da navegação de oportunidades.
- **Problema:** no detalhe, as informações do edital e o QR ocupavam uma faixa larga e verticalmente espaçada; o favorito ficava afastado do acesso ao PNCP. O diálogo de busca por voz mudava de dimensões entre modos, seus estados de erro e pausa não mantinham ações úteis e o conteúdo podia exigir rolagem interna em telas baixas.
- **Solução:** o cabeçalho do edital usa uma grade responsiva: informações à esquerda e acesso oficial/QR à direita em telas grandes; em tablet e celular o QR e as ações ficam abaixo das informações, sem overflow horizontal. A ação de salvar fica alinhada com o botão “Abrir no PNCP”. A busca mantém dimensões entre os modos de texto e voz, oferece mensagens e controles para erro, pausa, nova tentativa e retorno, e comprime o conteúdo em janelas de pouca altura.
- **Decisões técnicas:** a grade usa os breakpoints existentes do Tailwind (`lg` e `xl`) e uma coluna de informações limitada a 32rem em telas largas; o componente reutilizável `OfficialLinkQr` recebe uma ação final opcional. A janela usa altura responsiva baseada em `100dvh`; os estilos de baixa altura são restritos às classes `.voice-search-*`. Nenhuma regra de negócio do edital ou do reconhecimento de voz foi alterada.
- **Arquivos afetados:** `features/editais/edital-detalhe.tsx`, `features/opportunities/components/official-link-qr.tsx`, `features/opportunities/components/opportunity-sidebar.tsx`, `components/shadcn-studio/input/input-38.tsx`, `app/globals.css` e este registro.
- **Comportamento esperado:** em desktop, título, informações e QR ficam agrupados com ações visíveis; em telas menores as colunas viram uma coluna centralizada. A busca rápida mantém tamanho estável; a voz mostra estados acessíveis e controles claros sem cortar o microfone nem criar rolagem interna desnecessária.
- **Validações executadas:** Edge headless abriu a rota real do detalhe e registrou screenshots em 1440, 1024, 768 e 390 px; as larguras do documento permaneceram iguais às dos viewports (sem overflow horizontal). O botão do favorito permaneceu ao lado de “Abrir no PNCP”. O lint específico dos componentes de busca e o build de produção já haviam passado nesta rodada antes do ajuste final de largura da grade. Nesta última execução, a verificação automatizada da busca por voz não abriu o diálogo após Ctrl+K; a página respondeu HTTP 200, mas o estado visual de voz não foi revalidado nesta execução. `git diff --check` passou.
- **Limitações:** o reconhecimento real de fala depende do Web Speech API e da permissão do microfone; a interação com o diálogo não foi repetida com êxito no navegador automatizado desta checagem. A captura fornecida continha especificação textual, sem imagem de referência visual acessível.
- **Como demonstrar:** acessar `/oportunidades`, abrir “Ver detalhes” e conferir o cabeçalho em larguras desktop, tablet e celular. Para a voz, abrir a busca rápida pelo atalho Ctrl/Cmd+K e selecionar o microfone; testar permissão negada, pausa, nova tentativa, transcrição e retorno à busca.


## 2026-11-18 — Auditoria de exportações e responsividade do Analítico

- **Contexto:** o módulo Analítico reúne painéis reutilizáveis, gráficos próprios nos detalhes de fornecedores e painéis de comparação. A solicitação pediu SVG, duas modalidades de PDF, revisão dos formatos existentes, correção das logos mobile e limpeza documental.
- **Problema:** o menu dos painéis oferecia PNG, CSV, Excel e PDF somente com dados, mas não tinha SVG nem PDF com gráfico. Alguns gráficos próprios não tinham ação de exportação. O cabeçalho mobile não tinha logo e a gaveta podia repetir a logo da sidebar. Um histórico de termos repetia uma seção e o registro de links legais dizia que uma rota já existente ainda não existia.
- **Solução:** SVG e PDF visual + dados capturam o conteúdo atualmente renderizado. O PDF de dados continua usando a função existente. O PDF visual inclui o gráfico em resolução 4× e a tabela de dados paginada; o tamanho da imagem preserva a proporção. Quando a tabela está selecionada, o arquivo contém a tabela de dados, sem adicionar um gráfico. Foram acrescentadas exportações aos gráficos próprios de comparação e detalhe do fornecedor. Em mobile, a marca fica no cabeçalho e é ocultada somente na gaveta; em desktop, continua na sidebar.
- **Decisões técnicas:** o painel compartilhado já renderiza somente o ramo ativo (gráfico ou tabela); a exportação captura esse DOM e o dataset correspondente. html-to-image gera SVG e captura PNG em alta resolução; jsPDF e autoTable mantêm o PDF de dados existente e paginam o novo relatório. As exportações próprias usam os valores exibidos no gráfico. O layout acompanha o breakpoint existente de 768 px. Removido o log obsoleto feat-politica-de-privacidade.md e uma das duas seções repetidas sobre a página de termos em feat-terms-of-use.md. README, AGENTS, design system, QA de oportunidades, históricos substantivos e documentos legais foram preservados.
- **Arquivos afetados:** shared/components/copy-chart-button.tsx, features/analytics/comparison/results.tsx, features/analytics/suppliers/detail-page.tsx, shared/layout/app-shell.tsx, app/globals.css, docs/branch-updates/feat-terms-of-use.md, remoção de docs/branch-updates/feat-politica-de-privacidade.md e este registro.
- **Comportamento esperado:** SVG e PDF refletem a visualização ativa sem misturar tabela e gráfico. CSV, Excel e copiar PNG permanecem disponíveis. PDF somente dados preserva a apresentação existente; PDF visual combina gráfico e tabela quando o gráfico está selecionado. Em mobile até 767 px há uma logo no cabeçalho; a partir de 768 px permanece a logo da sidebar.
- **Validações executadas:** lint direcionado, build de produção (TypeScript e geração das 77 rotas) e suíte automatizada passaram; foram 44 arquivos e 308 testes. Edge headless exportou SVG de gráfico e tabela para linha/área, rosca e barras horizontais do dashboard: SVGs de gráfico continham os elementos SVG vetoriais sem tabela; SVGs de tabela continham a tabela sem os grupos do gráfico. Os PDFs começam com a assinatura %PDF-; o relatório com gráfico gerou cerca de 1,6 MB. Viewports 390, 767, 768, 1024 e 1440 px confirmaram a troca de logo sem overflow horizontal. Nenhum erro de página foi registrado. O lint global passou sem erros e manteve três avisos preexistentes em components/charts/y-axis.tsx e features/opportunities/portfolio-page.tsx. A checagem de diff não apontou problemas.
- **Limitações:** o PDF usa imagem PNG 4× para o gráfico; o relatório preserva a proporção e limita a altura para deixar espaço para os dados. O SVG usa foreignObject para preservar HTML, legendas e tabelas; programas vetoriais sem suporte a foreignObject podem não mostrar a composição completa. As rotas de fornecedor e comparação exigem dados autenticados e não foram exercitadas com uma sessão real.
- **Como demonstrar:** abrir /analitico, alternar cada painel entre gráfico e tabela e baixar SVG. Baixar PDF somente dados e PDF visualização + dados. Alternar para tema escuro e repetir a exportação. Comparar logos em 390, 767, 768 e 1024 px; abrir a gaveta mobile e confirmar que sua logo fica oculta.
