import { describe, expect, it } from 'vitest';

import { emptyOpportunityPipeline, moveOpportunityInPipeline } from './saved-opportunities';
import type { Opportunity } from './types';

const opportunity = { id: 'edital-1' } as Opportunity;

describe('moveOpportunityInPipeline', () => {
  it('move a oportunidade para a etapa escolhida sem duplicá-la', () => {
    const pipeline = { ...emptyOpportunityPipeline(), saved: [opportunity] };

    const next = moveOpportunityInPipeline(pipeline, opportunity.id, 'preparing');

    expect(next.saved).toEqual([]);
    expect(next.preparing).toEqual([opportunity]);
    expect(Object.values(next).flat()).toHaveLength(1);
  });

  it('preserva o pipeline quando a oportunidade não existe', () => {
    const pipeline = emptyOpportunityPipeline();

    expect(moveOpportunityInPipeline(pipeline, 'ausente', 'submitted')).toBe(pipeline);
  });
});
