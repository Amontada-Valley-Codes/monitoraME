import type { Opportunity } from './types';

export type OpportunityStatus = Opportunity['status'];
export type DeadlineRange = 'all' | 'today' | '3' | '7' | '15' | '30';
export type EstimatedValueRange = 'up-to-10k' | '10k-50k' | '50k-100k' | '100k-500k' | 'over-500k';

export type MatchingFiltersValue = {
  query: string;
  minimumScore: '0' | '70' | '80' | '90';
  cities: string[];
  modalities: string[];
  deadline: DeadlineRange;
  valueRanges: EstimatedValueRange[];
  statuses: OpportunityStatus[];
  organizations: string[];
};

export const initialMatchingFilters: MatchingFiltersValue = {
  query: '',
  minimumScore: '0',
  cities: [],
  modalities: [],
  deadline: 'all',
  valueRanges: [],
  statuses: ['open'],
  organizations: [],
};

const valueRangePredicates: Record<EstimatedValueRange, (value: number) => boolean> = {
  'up-to-10k': (value) => value <= 10_000,
  '10k-50k': (value) => value > 10_000 && value <= 50_000,
  '50k-100k': (value) => value > 50_000 && value <= 100_000,
  '100k-500k': (value) => value > 100_000 && value <= 500_000,
  'over-500k': (value) => value > 500_000,
};

function matchesDeadline(closingDate: string, range: DeadlineRange, now: Date) {
  if (range === 'all') return true;
  const closing = new Date(closingDate);
  if (Number.isNaN(closing.getTime()) || closing < now) return false;

  const limit = new Date(now);
  limit.setHours(23, 59, 59, 999);
  if (range !== 'today') limit.setDate(limit.getDate() + Number(range));
  return closing <= limit;
}

export function filterMatchingOpportunities(opportunities: Opportunity[], filters: MatchingFiltersValue, now = new Date()) {
  const query = filters.query.trim().toLocaleLowerCase('pt-BR');
  const minimumScore = Number(filters.minimumScore);

  return opportunities
    .filter((item) => {
      const matchesQuery = !query || `${item.title} ${item.organization}`.toLocaleLowerCase('pt-BR').includes(query);
      const matchesCity = filters.cities.length === 0 || filters.cities.includes(item.city);
      const matchesModality = filters.modalities.length === 0 || filters.modalities.includes(item.modality);
      const matchesStatus = filters.statuses.length === 0 || filters.statuses.includes(item.status);
      const matchesOrganization = filters.organizations.length === 0 || filters.organizations.includes(item.organization);
      const matchesValue = filters.valueRanges.length === 0 || (Number.isFinite(item.estimatedValue) && filters.valueRanges.some((range) => valueRangePredicates[range](item.estimatedValue)));

      return matchesQuery
        && item.matchScore >= minimumScore
        && matchesCity
        && matchesModality
        && matchesDeadline(item.closingDate, filters.deadline, now)
        && matchesValue
        && matchesStatus
        && matchesOrganization;
    })
    .sort((left, right) => right.matchScore - left.matchScore);
}
