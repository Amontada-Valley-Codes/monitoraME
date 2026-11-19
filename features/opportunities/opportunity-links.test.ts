import { describe, expect, it } from 'vitest';
import { opportunityDetailsHref } from './opportunity-links';

describe('opportunity details links', () => {
  it('keeps PNCP identifier and year in separate route segments', () => {
    expect(opportunityDetailsHref('07954480000179-1-027246/2026'))
      .toBe('/oportunidades/edital/07954480000179-1-027246/2026');
  });

  it('encodes each route segment independently', () => {
    expect(opportunityDetailsHref('id com espaço/2026'))
      .toBe('/oportunidades/edital/id%20com%20espa%C3%A7o/2026');
  });
});
