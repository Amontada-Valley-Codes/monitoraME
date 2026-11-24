import { z } from 'zod';
import { apiRequest } from '@/lib/http/api-client';

const nullableText = z.string().nullable();
export const opportunityMatchSchema = z.object({
  procurementId: z.string(),
  pncpControlNumber: nullableText.optional(),
  title: z.string(),
  objectText: nullableText.optional(),
  agencyName: nullableText.optional(),
  municipality: nullableText.optional(),
  municipalityCode: nullableText.optional(),
  state: nullableText.optional(),
  modality: nullableText.optional(),
  estimatedValue: z.number().nullable().optional(),
  proposalDeadline: nullableText.optional(),
  publicUrl: nullableText.optional(),
  officialStatus: z.string().optional(),
  rankingScore: z.number().min(0).max(1).nullable().optional(),
  matchLevel: z.string().nullable().optional(),
  eligibility: z.string().optional(),
  reasonCodes: z.array(z.string()).optional(),
  warnings: z.array(z.string()).optional(),
  evidence: z.array(z.object({ sourceField: z.string(), snippet: z.string() }).passthrough()).optional(),
  profileVersion: z.number().nullable().optional(),
  procurementVersion: z.number().nullable().optional(),
  calculatedAt: nullableText.optional(),
  status: z.enum(['ready', 'pending', 'stale']).optional(),
  description: nullableText.optional(),
  items: z.array(z.object({ id: z.string(), description: z.string() }).passthrough()).optional(),
}).passthrough();

export type OpportunityMatchDto = z.infer<typeof opportunityMatchSchema>;
export type MatchFeedDto = {
  items: OpportunityMatchDto[];
  nextCursor: string | null;
  lastCalculatedAt: string | null;
  refreshStatus: 'ready' | 'pending' | 'stale';
};
export type MatchingSubmissionDto = { jobId: string; status: 'QUEUED' | 'PROCESSING' | 'FAILED'; profileVersion: number };
export const recommendationItemSchema = z.object({
  company_id: z.string(),
  edital: z.object({
    procurement_id: z.string(), source: z.string(), external_id: z.string(), object: z.string(), url: z.string().url(), version: z.string(),
    agency_name: nullableText.optional(), modality: nullableText.optional(), estimated_value: z.number().nullable().optional(),
    proposal_deadline: nullableText.optional(), municipality: nullableText.optional(), state: nullableText.optional(),
  }).passthrough(),
  score: z.number(), compatibility_level: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  eligibility: z.enum(['ELIGIBLE', 'INELIGIBLE', 'NOT_CONFIRMED']),
  warning_codes: z.array(z.string()), reason_codes: z.array(z.string()),
  profile_version: z.string(), matching_version: z.string(), taxonomy_version: z.string(),
  model_version: z.string().nullable(), processed_at: z.string(),
  evidence: z.unknown().optional(), justifications: z.unknown().optional(), data_confidence: z.unknown().optional(),
}).passthrough();
export type RecommendationDto = z.infer<typeof recommendationItemSchema>;
export type RecommendationsDto = { total: number; page: number; per_page: number; results: RecommendationDto[] };

const submissionSchema = z.object({ jobId: z.string().uuid(), status: z.enum(['QUEUED', 'PROCESSING', 'FAILED']), profileVersion: z.number().int().nonnegative() });
const matchFeedSchema = z.object({
  items: z.array(opportunityMatchSchema),
  nextCursor: z.string().nullable(),
  lastCalculatedAt: z.string().nullable(),
  refreshStatus: z.enum(['ready', 'pending', 'stale']),
}).passthrough();
const recommendationSchema = z.object({
  total: z.number().int().nonnegative(), page: z.number().int().positive(), per_page: z.number().int().positive(),
  // O backend guarda snapshots do Pipeline sem normalizar seu formato. Validamos que cada payload
  // é um objeto JSON e validamos novamente os campos de oportunidade antes de apresentá-lo.
  results: z.array(recommendationItemSchema),
}).passthrough();
const savedOpportunitySchema = z.object({
  id: z.string(),
  procurementId: z.string(),
  snapshot: z.record(z.string(), z.unknown()),
  matchSnapshot: z.record(z.string(), z.unknown()).nullable().optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED']),
  createdAt: z.string().optional(),
}).passthrough();
const savedListSchema = z.object({
  items: z.array(savedOpportunitySchema),
  nextCursor: z.string().nullable(),
  summary: z.record(z.string(), z.unknown()).optional(),
}).passthrough();

export function submitMatchingProfile() {
  return apiRequest<unknown>('/api/opportunities/matching-profile/submit', { method: 'POST' }).then((value) => submissionSchema.parse(value));
}

export function getMatches(query: { cursor?: string; limit?: number }) {
  return apiRequest<unknown>('/api/opportunities/matches', {
    passiveAuth: true,
    query: { limit: query.limit ?? 20, ...(query.cursor ? { cursor: query.cursor } : {}) },
  }).then((value) => matchFeedSchema.parse(value) as MatchFeedDto);
}

export function getMatch(procurementId: string) {
  return apiRequest<unknown>(`/api/opportunities/matches/${encodeURIComponent(procurementId)}`)
    .then((value) => opportunityMatchSchema.parse(value));
}

export function getRecommendations(page: number, perPage = 20, filters: { eligibility?: RecommendationDto['eligibility']; compatibility_level?: RecommendationDto['compatibility_level'] } = {}) {
  return apiRequest<unknown>('/api/opportunities/matching-recommendations', {
    query: { page, per_page: perPage, ...filters },
  }).then((value) => recommendationSchema.parse(value) as RecommendationsDto);
}

export function saveMatch(procurementId: string) {
  const yearMatch = procurementId.match(/^(.+)\/(\d{4})$/);
  const path = yearMatch
    ? `/api/opportunities/pncp/${encodeURIComponent(yearMatch[1])}/${yearMatch[2]}/save`
    : `/api/opportunities/pncp/${encodeURIComponent(procurementId)}/save`;
  return apiRequest<{ created: boolean; restored?: boolean; opportunity: unknown }>(
    path,
    { method: 'POST' },
  );
}

export function removeMatch(procurementId: string) {
  return apiRequest<void>(
    `/api/opportunities/opportunities/${encodeURIComponent(procurementId)}/save`,
    { method: 'DELETE' },
  );
}

export function getSavedOpportunities(query: { status?: 'ACTIVE' | 'ARCHIVED'; cursor?: string; limit?: number } = {}) {
  return apiRequest<unknown>('/api/opportunities/opportunities/saved', {
    query: { status: query.status ?? 'ACTIVE', limit: query.limit ?? 50, ...(query.cursor ? { cursor: query.cursor } : {}) },
  }).then((value) => savedListSchema.parse(value));
}

export async function getAllActiveSavedOpportunityIds() {
  const ids = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await getSavedOpportunities({ status: 'ACTIVE', limit: 100, cursor });
    page.items.forEach((item) => ids.add(item.procurementId));
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return [...ids];
}

export function toOpportunity(match: OpportunityMatchDto) {
  const score = match.rankingScore == null ? null : Math.round(match.rankingScore * 100);
  const deadline = match.proposalDeadline ?? match.calculatedAt;
  return {
    id: match.procurementId,
    organization: match.agencyName ?? 'Órgão público',
    title: match.title,
    description: match.description ?? match.objectText ?? 'Detalhes do edital disponíveis na fonte oficial.',
    modality: match.modality ?? 'Modalidade não informada',
    estimatedValue: match.estimatedValue ?? 0,
    openingDate: match.calculatedAt ?? new Date(0).toISOString(),
    city: match.municipality ?? 'Município não informado',
    state: match.state ?? '--',
    source: 'PNCP',
    officialUrl: match.publicUrl ?? undefined,
    closingDate: deadline ?? new Date(0).toISOString(),
    matchScore: score ?? 0,
    confidence: score ?? 0,
    matchReasons: match.reasonCodes ?? [],
    relatedCnaes: [],
    status: 'open' as const,
  };
}
