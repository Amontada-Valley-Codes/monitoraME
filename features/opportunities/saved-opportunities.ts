import type { Opportunity } from './types'

export const SAVED_OPPORTUNITIES_KEY = 'monitorame:saved-opportunities'
export const SAVED_PIPELINE_KEY = 'monitorame:saved-opportunities-pipeline'
export const SAVED_OPPORTUNITIES_REVISION_KEY = 'monitorame:saved-opportunities-revision'
export const SAVED_OPPORTUNITIES_HISTORY_KEY = 'monitorame:saved-opportunities-history'
export const SAVED_OPPORTUNITIES_HISTORY_EVENT = 'monitorame:saved-opportunities-history-change'
export const SAVED_OPPORTUNITIES_EVENT = 'monitorame:saved-opportunities-change'

export type SavedOpportunityHistoryEntry = {
  id: string
  saved_at: string
  saved_at_source?: 'recorded' | 'recovered'
  action?: 'saved' | 'removed'
  opportunity: Opportunity
}

export type SaveOpportunityResult = 'saved' | 'already-saved' | 'error'
export type RemoveOpportunityResult = 'removed' | 'not-found' | 'error'

function safeStorageGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function isOpportunity(value: unknown): value is Opportunity {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<Opportunity>
  const validStatuses: Opportunity['status'][] = ['open', 'suspended', 'closed', 'revoked', 'cancelled']
  return typeof candidate.id === 'string'
    && typeof candidate.title === 'string'
    && typeof candidate.organization === 'string'
    && typeof candidate.description === 'string'
    && typeof candidate.city === 'string'
    && typeof candidate.state === 'string'
    && typeof candidate.modality === 'string'
    && typeof candidate.source === 'string'
    && typeof candidate.estimatedValue === 'number'
    && Number.isFinite(candidate.estimatedValue)
    && typeof candidate.openingDate === 'string'
    && typeof candidate.closingDate === 'string'
    && typeof candidate.matchScore === 'number'
    && Number.isFinite(candidate.matchScore)
    && typeof candidate.confidence === 'number'
    && Number.isFinite(candidate.confidence)
    && Array.isArray(candidate.matchReasons)
    && candidate.matchReasons.every((reason) => typeof reason === 'string')
    && Array.isArray(candidate.relatedCnaes)
    && candidate.relatedCnaes.every((cnae) => typeof cnae === 'string')
    && typeof candidate.status === 'string'
    && validStatuses.includes(candidate.status as Opportunity['status'])
    && (candidate.officialUrl === undefined || typeof candidate.officialUrl === 'string')
}

export const OPPORTUNITY_STAGES = [
  { id: 'saved', label: 'Editais salvos' },
  { id: 'preparing', label: 'Em preparação' },
  { id: 'submitted', label: 'Proposta enviada (registro manual)' },
] as const

export type OpportunityStage = (typeof OPPORTUNITY_STAGES)[number]['id']
export type OpportunityPipeline = Record<OpportunityStage, Opportunity[]>

export const emptyOpportunityPipeline = (): OpportunityPipeline => ({
  saved: [],
  preparing: [],
  submitted: [],
})

export function moveOpportunityInPipeline(
  pipeline: OpportunityPipeline,
  opportunityId: string,
  nextStage: OpportunityStage,
): OpportunityPipeline {
  const opportunity = Object.values(pipeline).flat().find((item) => item.id === opportunityId)
  if (!opportunity) return pipeline

  const next = Object.fromEntries(
    Object.entries(pipeline).map(([stage, items]) => [stage, items.filter((item) => item.id !== opportunityId)]),
  ) as OpportunityPipeline
  next[nextStage] = [opportunity, ...next[nextStage]]
  return next
}

export function readSavedOpportunities(): Opportunity[] {
  try {
    const raw = safeStorageGet(SAVED_OPPORTUNITIES_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(isOpportunity) : []
  } catch {
    return []
  }
}

export function saveOpportunity(opportunity: Opportunity, attempt = 0): SaveOpportunityResult {
  const baseRevision = safeStorageGet(SAVED_OPPORTUNITIES_REVISION_KEY)
  const saved = readSavedOpportunities()
  const allSaved = readAllSavedOpportunities()
  if (!allSaved.some((item) => item.id === opportunity.id)) {
    const history = readSavedOpportunityHistory()
    const pipeline = readOpportunityPipeline()
    const previousHistory = safeStorageGet(SAVED_OPPORTUNITIES_HISTORY_KEY)
    const previousSaved = safeStorageGet(SAVED_OPPORTUNITIES_KEY)
    const previousPipeline = safeStorageGet(SAVED_PIPELINE_KEY)
    const entry = createSavedOpportunityHistoryEntry(opportunity, 'saved')
    const nextPipeline = removeOpportunityFromPipeline(pipeline, opportunity.id)
    nextPipeline.saved = [opportunity, ...nextPipeline.saved]
    if (safeStorageGet(SAVED_OPPORTUNITIES_REVISION_KEY) !== baseRevision) {
      return attempt < 2 ? saveOpportunity(opportunity, attempt + 1) : 'error'
    }
    const nextRevision = `${Date.now()}:${Math.random().toString(36).slice(2, 9)}`
    try {
      localStorage.setItem(SAVED_OPPORTUNITIES_HISTORY_KEY, JSON.stringify([entry, ...history]))
      localStorage.setItem(SAVED_OPPORTUNITIES_KEY, JSON.stringify([opportunity, ...saved]))
      localStorage.setItem(SAVED_PIPELINE_KEY, JSON.stringify(nextPipeline))
      localStorage.setItem(SAVED_OPPORTUNITIES_REVISION_KEY, nextRevision)
    } catch {
      restoreStorage(SAVED_OPPORTUNITIES_HISTORY_KEY, previousHistory)
      restoreStorage(SAVED_OPPORTUNITIES_KEY, previousSaved)
      restoreStorage(SAVED_PIPELINE_KEY, previousPipeline)
      restoreStorage(SAVED_OPPORTUNITIES_REVISION_KEY, baseRevision)
      return 'error'
    }
    emitSavedOpportunitiesChange(true)
    return 'saved'
  }

  return ensureSavedOpportunityInHistory(opportunity) ? 'already-saved' : 'error'
}

function createSavedOpportunityHistoryEntry(
  opportunity: Opportunity,
  action: 'saved' | 'removed',
): SavedOpportunityHistoryEntry {
  return {
    id: `${opportunity.id}:${action}:${Date.now()}:${Math.random().toString(36).slice(2, 9)}`,
    saved_at: new Date().toISOString(),
    saved_at_source: 'recorded',
    action,
    opportunity,
  }
}

function restoreStorage(key: string, previousValue: string | null) {
  try {
    if (previousValue === null) localStorage.removeItem(key)
    else localStorage.setItem(key, previousValue)
  } catch { /* best-effort rollback for browser storage */ }
}

function emitSavedOpportunitiesChange(historyChanged = false) {
  if (historyChanged) window.dispatchEvent(new Event(SAVED_OPPORTUNITIES_HISTORY_EVENT))
  window.dispatchEvent(new Event(SAVED_OPPORTUNITIES_EVENT))
}

function ensureSavedOpportunityInHistory(opportunity: Opportunity): boolean {
  const history = readSavedOpportunityHistory()
  if (history.some((entry) => entry.opportunity.id === opportunity.id)) return true

  const next = reconcileSavedOpportunityHistory([opportunity], history)
  try {
    localStorage.setItem(SAVED_OPPORTUNITIES_HISTORY_KEY, JSON.stringify(next))
    window.dispatchEvent(new Event(SAVED_OPPORTUNITIES_HISTORY_EVENT))
    return true
  } catch {
    return false
  }
}

export function readSavedOpportunityHistory(): SavedOpportunityHistoryEntry[] {
  return parseSavedOpportunityHistory(safeStorageGet(SAVED_OPPORTUNITIES_HISTORY_KEY))
}

export function parseSavedOpportunityHistory(raw: string | null): SavedOpportunityHistoryEntry[] {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []

    return parsed.filter((entry): entry is SavedOpportunityHistoryEntry => {
      if (!entry || typeof entry !== 'object') return false
      const candidate = entry as Partial<SavedOpportunityHistoryEntry>
      return typeof candidate.id === 'string'
        && typeof candidate.saved_at === 'string'
        && Number.isFinite(new Date(candidate.saved_at).getTime())
        && (candidate.saved_at_source === undefined || candidate.saved_at_source === 'recorded' || candidate.saved_at_source === 'recovered')
        && (candidate.action === undefined || candidate.action === 'saved' || candidate.action === 'removed')
        && isOpportunity(candidate.opportunity)
    })
  } catch {
    return []
  }
}

export function reconcileSavedOpportunityHistory(
  saved: Opportunity[],
  history: SavedOpportunityHistoryEntry[],
  recoveredAt = new Date().toISOString(),
): SavedOpportunityHistoryEntry[] {
  const latestActions = new Map<string, SavedOpportunityHistoryEntry['action']>()
  ;[...history]
    .sort((left, right) => new Date(right.saved_at).getTime() - new Date(left.saved_at).getTime())
    .forEach((entry) => {
      if (!latestActions.has(entry.opportunity.id)) latestActions.set(entry.opportunity.id, entry.action ?? 'saved')
    })
  const recovered = saved
    .filter((opportunity) => latestActions.get(opportunity.id) !== 'saved')
    .map<SavedOpportunityHistoryEntry>((opportunity) => ({
      id: `${opportunity.id}:recovered:${recoveredAt}`,
      saved_at: recoveredAt,
      saved_at_source: 'recovered',
      action: 'saved',
      opportunity,
    }))

  return recovered.length > 0 ? [...recovered, ...history] : history
}

export function synchronizeSavedOpportunityHistory(): boolean {
  const history = readSavedOpportunityHistory()
  const next = reconcileSavedOpportunityHistory(readAllSavedOpportunities(), history)
  if (next === history) return true

  try {
    localStorage.setItem(SAVED_OPPORTUNITIES_HISTORY_KEY, JSON.stringify(next))
    window.dispatchEvent(new Event(SAVED_OPPORTUNITIES_HISTORY_EVENT))
    return true
  } catch {
    return false
  }
}

export function removeSavedOpportunity(id: string, attempt = 0): RemoveOpportunityResult {
  const baseRevision = safeStorageGet(SAVED_OPPORTUNITIES_REVISION_KEY)
  const opportunity = readAllSavedOpportunities().find((item) => item.id === id)
  if (!opportunity) return 'not-found'

  const saved = readSavedOpportunities().filter((item) => item.id !== id)
  const history = readSavedOpportunityHistory()
  const pipeline = removeOpportunityFromPipeline(readOpportunityPipeline(), id)
  const previousSaved = safeStorageGet(SAVED_OPPORTUNITIES_KEY)
  const previousHistory = safeStorageGet(SAVED_OPPORTUNITIES_HISTORY_KEY)
  const previousPipeline = safeStorageGet(SAVED_PIPELINE_KEY)
  const entry = createSavedOpportunityHistoryEntry(opportunity, 'removed')
  if (safeStorageGet(SAVED_OPPORTUNITIES_REVISION_KEY) !== baseRevision) {
    return attempt < 2 ? removeSavedOpportunity(id, attempt + 1) : 'error'
  }
  const nextRevision = `${Date.now()}:${Math.random().toString(36).slice(2, 9)}`
  try {
    localStorage.setItem(SAVED_OPPORTUNITIES_KEY, JSON.stringify(saved))
    localStorage.setItem(SAVED_PIPELINE_KEY, JSON.stringify(pipeline))
    localStorage.setItem(SAVED_OPPORTUNITIES_HISTORY_KEY, JSON.stringify([entry, ...history]))
    localStorage.setItem(SAVED_OPPORTUNITIES_REVISION_KEY, nextRevision)
  } catch {
    restoreStorage(SAVED_OPPORTUNITIES_KEY, previousSaved)
    restoreStorage(SAVED_PIPELINE_KEY, previousPipeline)
    restoreStorage(SAVED_OPPORTUNITIES_HISTORY_KEY, previousHistory)
    restoreStorage(SAVED_OPPORTUNITIES_REVISION_KEY, baseRevision)
    return 'error'
  }
  emitSavedOpportunitiesChange(true)
  return 'removed'
}

function removeOpportunityFromPipeline(pipeline: OpportunityPipeline, id: string): OpportunityPipeline {
  return Object.fromEntries(
    Object.entries(pipeline).map(([stage, items]) => [stage, items.filter((item) => item.id !== id)]),
  ) as OpportunityPipeline
}

export function readOpportunityPipeline(): OpportunityPipeline {
  let stored = emptyOpportunityPipeline()
  try {
    const raw = safeStorageGet(SAVED_PIPELINE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (parsed && typeof parsed === 'object') {
      stored = Object.fromEntries(
        OPPORTUNITY_STAGES.map(({ id }) => {
          const items = (parsed as Record<string, unknown>)[id]
          return [id, Array.isArray(items) ? items.filter(isOpportunity) : []]
        }),
      ) as OpportunityPipeline
    }
  } catch { /* malformed demo storage is ignored */ }

  const seenIds = new Set<string>()
  stored = Object.fromEntries(
    OPPORTUNITY_STAGES.map(({ id }) => [
      id,
      stored[id].filter((item) => {
        if (seenIds.has(item.id)) return false
        seenIds.add(item.id)
        return true
      }),
    ]),
  ) as OpportunityPipeline
  const existingIds = new Set(Object.values(stored).flat().map((item) => item.id))
  stored.saved = [...readSavedOpportunities().filter((item) => !existingIds.has(item.id)), ...stored.saved]
  return stored
}

export function writeOpportunityPipeline(
  pipeline: OpportunityPipeline,
  expectedRevision?: string,
): boolean {
  const baseRevision = safeStorageGet(SAVED_OPPORTUNITIES_REVISION_KEY)
  const normalized = Object.fromEntries(
    OPPORTUNITY_STAGES.map(({ id }) => [id, pipeline[id].filter(isOpportunity)]),
  ) as OpportunityPipeline
  if (expectedRevision !== undefined && (baseRevision ?? '0') !== expectedRevision) return false
  if (safeStorageGet(SAVED_OPPORTUNITIES_REVISION_KEY) !== baseRevision) return false
  const previousPipeline = safeStorageGet(SAVED_PIPELINE_KEY)
  const nextRevision = `${Date.now()}:${Math.random().toString(36).slice(2, 9)}`
  try {
    localStorage.setItem(SAVED_PIPELINE_KEY, JSON.stringify(normalized))
    localStorage.setItem(SAVED_OPPORTUNITIES_REVISION_KEY, nextRevision)
    emitSavedOpportunitiesChange()
    return true
  } catch {
    restoreStorage(SAVED_PIPELINE_KEY, previousPipeline)
    restoreStorage(SAVED_OPPORTUNITIES_REVISION_KEY, baseRevision)
    return false
  }
}

export function readAllSavedOpportunities(): Opportunity[] {
  const saved = readSavedOpportunities()
  const pipelineItems = Object.values(readOpportunityPipeline()).flat()
  const all = [...saved, ...pipelineItems]
  return all.filter((item, index) => all.findIndex((candidate) => candidate.id === item.id) === index)
}

export function getSavedOpportunitiesStorageSnapshot(): string {
  return `${safeStorageGet(SAVED_OPPORTUNITIES_KEY) ?? '[]'}\u0000${safeStorageGet(SAVED_PIPELINE_KEY) ?? '{}'}\u0000${safeStorageGet(SAVED_OPPORTUNITIES_REVISION_KEY) ?? '0'}`
}
