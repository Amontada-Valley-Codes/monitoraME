# Integração das rotas de editais no frontend

Este guia descreve como consumir no frontend as rotas públicas de consulta de editais expostas pelo Backend em `/editais`. O frontend conversa com o Backend; `/pncp/editais` é o caminho interno usado pelo Backend para consultar o Pipeline e não deve aparecer nas chamadas do navegador.

## Escopo

As rotas são consultas somente leitura. Elas mostram dados sincronizados do PNCP, mas não enviam propostas, não alteram o edital e não iniciam sincronização. A interface deve manter a proveniência oficial e oferecer um link para a publicação do edital no PNCP quando esse endereço estiver disponível.

## Rotas disponíveis

| Uso na interface | Método e rota do Backend | Observações |
| --- | --- | --- |
| Listar e pesquisar | `GET /editais` | `pagina` e `tamanho_pagina` são obrigatórios; filtros opcionais incluem busca e anos de publicação/compra. |
| Consultar edital | `GET /editais/{external_id}` | O identificador pode conter `/`, por exemplo `123456/2026`. |
| Ver itens | `GET /editais/{external_id}/itens` | Coleção de itens associada ao edital. |
| Ver anexos | `GET /editais/{external_id}/anexos` | Metadados/links locais dos anexos disponíveis. |
| Ver histórico | `GET /editais/{external_id}/historico` | Pode indicar histórico ausente ou desatualizado. |

Confirme no Swagger do Backend os nomes e tipos de filtros opcionais, envelope de paginação e os campos exatos das respostas antes de fixar os DTOs. Não use os tipos internos do Pipeline como contrato direto do navegador.

## Organização recomendada

Mantenha os componentes de tela separados da comunicação HTTP:

- `features/editais/types.ts`: DTOs correspondentes exatamente ao contrato público do Backend;
- `features/editais/editais-api.ts`: funções tipadas de listagem, detalhe, itens, anexos e histórico;
- `features/editais/queries.ts`: chaves de consulta e hooks React Query, se esse padrão for adotado no restante do módulo;
- `features/editais/pages/` e `components/`: listagem, filtros, detalhes e estados de interface;
- `app/editais/` e `app/editais/[externalId]/`: rotas de página Next.js, ajustadas à convenção de roteamento já usada no projeto.

Use a camada HTTP compartilhada já existente no repositório (por exemplo `apiRequest`) e o prefixo/configuração de API do projeto. Não chame diretamente o Pipeline nem duplique sua URL no cliente.

Exemplo conceitual de serviço:

```ts
export type EditaisQuery = {
  pagina: number;
  tamanho_pagina: number;
  busca?: string;
  ano_publicacao?: number;
  ano_compra?: number;
};

export const editaisApi = {
  listar: (query: EditaisQuery) =>
    apiRequest<EditaisListDto>(`/api/editais?${new URLSearchParams(
      Object.entries(query).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)]),
    )}`),
  detalhe: (externalId: string) =>
    apiRequest<EditalDetailDto>(`/api/editais/${encodeURIComponent(externalId)}`),
};
```

O exemplo presume proxies same-origin em `/api/editais`. Se o projeto optar por chamar o Backend diretamente, use a configuração e autenticação já adotadas pela camada de serviços, sem expor segredos. Para identificadores com `/`, `encodeURIComponent` produz `%2F`; validar no proxy/backend que o roteador preserva esse caminho. O Backend já precisa aceitar a forma de caminho com segmentos decodificados, como `/editais/123456/2026/itens`, conforme seu contrato.

## Listagem e filtros

- Envie sempre `pagina` (a partir de 1) e `tamanho_pagina` (entre 1 e 100, conforme validação atual do Backend).
- Mantenha os filtros aplicados na URL da página para permitir compartilhamento, voltar/avançar e recarregar sem perder o estado.
- Ao alterar busca ou filtros, reinicie `pagina` para 1.
- Faça debounce somente no campo de texto; filtros explícitos devem ser aplicados de forma previsível.
- Mostre quantidade/paginação usando os metadados retornados pelo Backend. Não deduza total a partir do tamanho da página.
- Não calcule situação, elegibilidade ou compatibilidade localmente como se fossem resultados oficiais.

## Página de detalhes

A página deve carregar o detalhe principal e, em consultas separadas, itens, anexos e histórico. Isso permite apresentar cada seção com seu próprio carregamento, erro e estado vazio. Preserve o identificador externo em links e navegação; não trate `/` como separador sem codificar/decodificar conforme o contrato do roteador.

Inclua um link para a fonte oficial do PNCP quando houver URL oficial no DTO. Informe que os registros exibidos vêm da sincronização local e apresente a data de atualização/fonte quando fornecidas pela API.

## Estados de interface

Trate explicitamente:

- carregamento inicial e carregamento de uma nova página;
- lista vazia sem filtros e busca sem resultados;
- edital inexistente (`404`);
- parâmetros rejeitados (`422` ou validação `400`, conforme resposta do Backend);
- falha/indisponibilidade do Backend (`5xx`), com ação para tentar novamente;
- seção sem itens/anexos;
- histórico ausente ou desatualizado (`historico: null`, `disponivel: false`), sem sugerir que o edital não tem histórico oficial;
- resposta em cache e atualização solicitada, sem prometer sincronização com o PNCP.

As rotas de consulta podem retornar erros estruturados do Backend, como `{ error: { code, message, details, request_id } }`; a camada de serviço deve preservar status, mensagem útil e `request_id` para suporte. Respostas de validação genérica podem usar outro formato, então normalize erros sem assumir um único envelope.

## Cache e atualização

As respostas são leituras locais do Pipeline e podem usar cache. O Backend aceita os cabeçalhos `X-Refresh-Force: true`, `X-Force-Refresh: true` e `Cache-Control: no-cache` para forçar a renovação da resposta de consulta. Isso não aciona coleta do PNCP nem workers. Encaminhe esses cabeçalhos somente por ação explícita de atualização do usuário, se essa capacidade for necessária na tela; preserve indicadores `X-Cache` e `X-Request-ID` quando a camada HTTP permitir.

Dados públicos de consulta podem ter cache curto no cliente, mas mantenha os tempos coerentes com a política de frescor da API. Não reutilize cache privado entre usuários para operações da carteira empresarial; as rotas de editais públicos devem permanecer separadas das rotas `/api/opportunities/*` autenticadas.

## Acessibilidade e produto

Use rótulos associados aos controles, suporte a teclado, foco visível, paginação acessível e mensagens de erro compreensíveis. Em listas, ofereça estado de carregamento sem deslocamentos bruscos e mantenha filtros utilizáveis em telas estreitas. Deixe claro que MonitoraME facilita a consulta, mas o edital e a participação são tratados na plataforma oficial; a aplicação não recebe propostas.

## Validações para a implementação

Antes de considerar a integração concluída:

1. Compare cada DTO com o Swagger atual do Backend.
2. Teste lista com filtros e paginação obrigatória, sem resultados e parâmetros inválidos.
3. Teste detalhe, itens, anexos e histórico para identificador com `/` e também codificado como `%2F`.
4. Confirme `404`, indisponibilidade e histórico ausente/desatualizado na interface.
5. Confira que o navegador chama o Backend via camada/proxy configurado e não a rota interna `/pncp/editais` do Pipeline.
6. Confira link oficial, origem e atualização do registro, navegação por teclado e layout responsivo.

Este documento é um guia de integração; não afirma que as páginas ou proxies `/api/editais` já existam neste checkout.
