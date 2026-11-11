# Integração da listagem de editais no frontend

Este guia descreve como consumir a listagem de editais PNCP pelo Backend MonitoraME. O frontend deve chamar o Backend; a comunicação com o Pipeline é interna.

## Endpoint

```http
GET {BACKEND_BASE_URL}/editais
```

A rota é pública e somente de leitura. Não requer `Authorization`/Bearer. Use a URL base já configurada pelo frontend para o Backend e não chame `/pncp/editais`, que é o caminho interno do Pipeline.

## Parâmetros

| Parâmetro | Tipo | Obrigatório | Regra |
| --- | --- | --- | --- |
| `pagina` | inteiro | Sim | Mínimo `1`. |
| `tamanho_pagina` | inteiro | Sim | De `1` a `100`. |
| `busca` | texto | Não | De 1 a 200 caracteres. Pesquisa parcial sem diferenciar maiúsculas no identificador ou objeto. Omita quando não houver busca. |
| `ano_publicacao` | inteiro | Não | De `2000` a `2100`. Filtra pelo ano de publicação. |
| `ano_compra` | inteiro | Não | De `2000` a `2100`. Filtra pelo ano da compra. |

Envie filtros e paginação como query string. Exemplo:

```http
GET /editais?pagina=1&tamanho_pagina=20&busca=material&ano_publicacao=2026
```

Exemplo com `fetch`:

```ts
type EditalResumo = {
  id: string;
  source: string;
  url_oficial: string | null;
  orgao: { cnpj: string | null; nome: string | null } | null;
  unidade: { codigo: string | null; nome: string | null } | null;
  objeto: string | null;
  modalidade: string | null;
  situacao: string | null;
  official_status: string | null;
  derived_status: string | null;
  data_quality_status: string | null;
  reason_codes: string[];
  data_confidence: number | null;
  status_evaluated_at: string | null;
  status_rule_version: string | null;
  sync_status: string | null;
  data_publicacao: string | null;
  ano_compra: number | null;
  prazo_proposta_final: string | null;
  atualizado_em: string | null;
  itens_disponiveis: boolean;
  anexos_disponiveis: boolean;
};

type ListarEditaisResponse = {
  dados: EditalResumo[];
  paginacao: {
    pagina: number;
    tamanho_pagina: number;
    total: number;
  };
};

async function listarEditais(filtros: {
  pagina: number;
  tamanho_pagina: number;
  busca?: string;
  ano_publicacao?: number;
  ano_compra?: number;
}): Promise<ListarEditaisResponse> {
  const query = new URLSearchParams();
  query.set('pagina', String(filtros.pagina));
  query.set('tamanho_pagina', String(filtros.tamanho_pagina));
  if (filtros.busca?.trim()) query.set('busca', filtros.busca.trim());
  if (filtros.ano_publicacao !== undefined)
    query.set('ano_publicacao', String(filtros.ano_publicacao));
  if (filtros.ano_compra !== undefined) query.set('ano_compra', String(filtros.ano_compra));

  const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_API_URL}/editais?${query}`);
  if (!response.ok) {
    throw new Error(`Falha ao listar editais (HTTP ${response.status})`);
  }
  return response.json() as Promise<ListarEditaisResponse>;
}
```

Adapte a leitura da URL base à configuração já usada pelo projeto. Em aplicações com renderização no servidor, prefira chamar o Backend pelo servidor quando isso fizer parte da arquitetura existente.

## Resposta de sucesso

`200 OK` retorna resumos dos editais e metadados da paginação:

```json
{
  "dados": [
    {
      "id": "80881915000192-1-000105/2026",
      "source": "PNCP",
      "url_oficial": "https://pncp.gov.br/app/editais/80881915000192/2026/105",
      "orgao": { "cnpj": "80881915000192", "nome": "Órgão Exemplo" },
      "unidade": { "codigo": "1", "nome": "Unidade Exemplo" },
      "objeto": "Aquisição de materiais",
      "modalidade": "Pregão - Eletrônico",
      "situacao": "Divulgada no PNCP",
      "official_status": "Divulgada no PNCP",
      "derived_status": "ABERTA",
      "data_quality_status": "VALID",
      "reason_codes": [],
      "data_confidence": 1.0,
      "status_evaluated_at": "2026-11-10T12:00:00Z",
      "status_rule_version": "pncp-status-v1",
      "sync_status": "SUCCEEDED",
      "data_publicacao": "2026-11-10",
      "ano_compra": 2026,
      "prazo_proposta_final": "2026-11-20T18:00:00Z",
      "atualizado_em": "2026-11-10T12:00:00Z",
      "itens_disponiveis": true,
      "anexos_disponiveis": true
    }
  ],
  "paginacao": { "pagina": 1, "tamanho_pagina": 20, "total": 1 }
}
```

O exemplo é ilustrativo; campos cujo dado não esteja disponível podem vir como `null`. `total` representa a quantidade total encontrada com os filtros, antes de aplicar a paginação. Sem resultados, a API responde `dados: []` e `total: 0`. A ordem é por prazo final crescente, com prazos nulos ao final; em caso de empate, prevalece a normalização mais recente. A listagem não inclui `dados_semanticos`.

## Paginação na interface

- Inicie com `pagina=1` e um `tamanho_pagina` compatível com o desenho da tela (por exemplo, `20`).
- Calcule a quantidade de páginas com `Math.ceil(paginacao.total / paginacao.tamanho_pagina)`.
- Ao mudar busca ou filtros, volte para a página `1` e faça uma nova requisição.
- Use os valores de `paginacao` retornados pela API para manter a navegação sincronizada.
- Mostre estado de carregamento, estado vazio e erro separadamente.

## Cache e atualização

O Backend pode servir a listagem pelo cache Redis. Respostas bem-sucedidas incluem `X-Request-ID` para correlação e `X-Cache: HIT|MISS` quando o estado do cache estiver disponível. O frontend pode ignorar esses cabeçalhos para renderizar a tela.

Para solicitar atualização da resposta em cache, envie um dos formatos abaixo na chamada:

```http
X-Refresh-Force: true
```

Também são aceitos `X-Force-Refresh: true` ou `Cache-Control: no-cache`. Isso solicita uma nova leitura ao Pipeline e atualiza o cache do Backend; não inicia coleta nem consulta o PNCP ao vivo. Use apenas quando houver uma ação de atualização explícita na interface, não em toda renderização.

## Erros esperados

| HTTP | Significado | Ação sugerida |
| --- | --- | --- |
| `400` | Parâmetros ausentes, fora dos limites ou query desconhecida. | Validar os campos antes do envio; sempre incluir `pagina` e `tamanho_pagina`. |
| `422` | O Pipeline rejeitou a consulta. | Exibir erro recuperável e registrar `X-Request-ID`, se presente, para diagnóstico. |
| `503` | Pipeline temporariamente indisponível. | Informar indisponibilidade temporária e permitir tentar novamente. |

## Referências de implementação

- Controlador e validação da rota: `src/infra/http/analytics/editais.controller.ts`.
- Contrato de leitura e tipos de query: `src/domains/analytics/application/repositories/pncp-editais.repository.ts`.
- Comportamento do cache: `docs/cache-pncp-backend.md`.
