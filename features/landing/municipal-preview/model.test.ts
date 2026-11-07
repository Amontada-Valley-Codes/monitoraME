import { describe, expect, it } from 'vitest';

import {
  formatCompactCents,
  formatCompetenceMonth,
  formatPercent,
  MunicipalPreviewResponseError,
  municipalAnalyticsHref,
  municipalityLabel,
  previewPeriods,
  toMunicipalPreview,
} from './model';

const now = new Date('2026-11-05T15:00:00Z');
const [currentPeriod, previousPeriod] = previewPeriods(now);

// Trimmed from a real /pipeline/tce/overview/municipal response (código 009, Alto Santo, 2025).
const altoSanto2025 = {
  fonte: 'TCE-CE/SIM',
  data_available: true,
  competencias_publicadas: ['2025-01', '2025-09', '2025-12', '2026-01'],
  kpis: {
    total_compras_centavos: 4399063455,
    total_compras_ME_centavos: 1715041683,
    percentual_participacao_me: 39.081909258683766,
    percentual_recursos_fora_municipio: 89.45590347252674,
    percentual_compras_fornecedores_locais: 10.300017188544965,
  },
  participacao_por_porte_empresarial: [
    { porte: 'MEI', valor_centavos: 9983355, percentual: 0.22694273683760718 },
    { porte: 'ME', valor_centavos: 1705058328, percentual: 38.75957565608701 },
    { porte: 'EPP', valor_centavos: 1328708856, percentual: 30.204357577288004 },
    { porte: 'DEMAIS', valor_centavos: 1344575711, percentual: 30.56504469085909 },
    { porte: 'NAO_IDENTIFICADO', valor_centavos: 10737205, percentual: 0.24407933892829015 },
  ],
  elementos_despesa: [{ codigo: '30', valor_final_centavos: 250861689 }],
  evolucao_compras_consideradas: [{ periodo: '2025-01', compras_consideradas_centavos: 428315537 }],
};

describe('previewPeriods', () => {
  it('consulta o ano corrente até o fim do mês atual e depois o exercício anterior completo', () => {
    expect(currentPeriod).toEqual({ year: 2026, data_inicial: '2026-01-01', data_final: '2026-11-30', partial: true });
    expect(previousPeriod).toEqual({ year: 2025, data_inicial: '2025-01-01', data_final: '2025-12-31', partial: false });
  });

  it('usa o último dia real de fevereiro', () => {
    expect(previewPeriods(new Date('2028-02-10T12:00:00Z'))[0].data_final).toBe('2028-02-29');
  });
});

describe('toMunicipalPreview', () => {
  it('projeta somente as três respostas públicas, copiando os percentuais do contrato', () => {
    const preview = toMunicipalPreview(altoSanto2025, previousPeriod, '009');

    expect(preview).toEqual({
      municipality_code: '009',
      year: 2025,
      partial: false,
      fallback_from_year: null,
      last_published_competence: '2025-12',
      total_paid_cents: 4399063455,
      sizes: [
        { segment: 'MICRO', percent: 39.081909258683766 },
        { segment: 'EPP', percent: 30.204357577288004 },
        { segment: 'DEMAIS', percent: 30.56504469085909 },
        { segment: 'NAO_IDENTIFICADO', percent: 0.24407933892829015 },
      ],
      local_share_percent: 10.300017188544965,
    });
  });

  it('não expõe séries, elementos de despesa nem valores por porte', () => {
    const preview = toMunicipalPreview(altoSanto2025, previousPeriod, '009');
    const serialized = JSON.stringify(preview);

    expect(serialized).not.toContain('elementos_despesa');
    expect(serialized).not.toContain('evolucao');
    expect(serialized).not.toContain('valor_centavos');
    expect(serialized).not.toContain('1715041683');
  });

  it('trata total zerado como período sem dados', () => {
    const zeroed = { ...altoSanto2025, kpis: { ...altoSanto2025.kpis, total_compras_centavos: 0 } };
    expect(toMunicipalPreview(zeroed, currentPeriod, '009')).toBeNull();
  });

  it('trata data_available=false como período sem dados', () => {
    expect(toMunicipalPreview({ ...altoSanto2025, data_available: false }, currentPeriod, '009')).toBeNull();
  });

  it('omite segmentos ausentes e participação local quando o contrato não os traz', () => {
    const partial = {
      kpis: { total_compras_centavos: 100 },
      participacao_por_porte_empresarial: [{ porte: 'EPP', percentual: 40 }],
    };
    const preview = toMunicipalPreview(partial, currentPeriod, '009');

    expect(preview?.sizes).toEqual([{ segment: 'EPP', percent: 40 }]);
    expect(preview?.local_share_percent).toBeNull();
    expect(preview?.last_published_competence).toBeNull();
  });

  it('rejeita resposta fora do contrato', () => {
    expect(() => toMunicipalPreview({ kpis: {} }, currentPeriod, '009')).toThrow(MunicipalPreviewResponseError);
    expect(() => toMunicipalPreview(null, currentPeriod, '009')).toThrow(MunicipalPreviewResponseError);
  });
});

describe('municipalAnalyticsHref', () => {
  it('mantém município e o mesmo período parcial da prévia', () => {
    expect(municipalAnalyticsHref('009', 2026, now)).toBe(
      '/analitico/municipios?municipality_tce_code=009&start_date=2026-01-01&end_date=2026-11-30',
    );
  });

  it('usa o exercício completo para anos encerrados', () => {
    expect(municipalAnalyticsHref('009', 2025, now)).toBe(
      '/analitico/municipios?municipality_tce_code=009&start_date=2025-01-01&end_date=2025-12-31',
    );
    expect(municipalAnalyticsHref('009', 2021, now)).toContain('start_date=2021-01-01&end_date=2021-12-31');
  });
});

describe('formatação', () => {
  it('formata nome de município em caixa de título', () => {
    expect(municipalityLabel('SAO GONCALO DO AMARANTE')).toBe('Sao Goncalo do Amarante');
    expect(municipalityLabel('AQUIRAZ')).toBe('Aquiraz');
  });

  it('formata valores e percentuais em pt-BR', () => {
    expect(formatCompactCents(2_090_000_000).replace(/\s/g, ' ')).toBe('R$ 20,9 mi');
    expect(formatPercent(27.08)).toBe('27,1%');
    expect(formatPercent(0)).toBe('0,0%');
  });

  it('converte competência em nome do mês', () => {
    expect(formatCompetenceMonth('2026-10')).toBe('outubro');
    expect(formatCompetenceMonth('2026')).toBeNull();
  });
});
