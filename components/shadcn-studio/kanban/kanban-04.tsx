'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Bookmark, CalendarClock, CircleDollarSign, Columns3, GripVertical, List, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
} from '@/components/ui/kanban'
import { cn } from '@/lib/utils'
import {
  moveOpportunityInPipeline,
  readAllSavedOpportunities,
  writeOpportunityPipeline,
  type OpportunityPipeline,
  type OpportunityStage,
} from '@/features/opportunities/saved-opportunities'
import { subscribeToSavedOpportunities, useSavedOpportunitiesStore } from '@/features/opportunities/use-saved-opportunities-store'
import type { Opportunity } from '@/features/opportunities/types'
import { KanbanOpportunityPreview } from '@/features/opportunities/components/kanban-opportunity-preview'
import { OpportunityListDetails } from '@/features/opportunities/components/opportunity-list-details'

const stageMeta: Record<OpportunityStage, { title: string; description: string; dot: string }> = {
  saved: { title: 'Editais salvos', description: 'Novas oportunidades', dot: 'bg-brand' },
  preparing: { title: 'Em preparação', description: 'Documentos e proposta', dot: 'bg-warning' },
  submitted: { title: 'Proposta enviada', description: 'Acompanhar resultado', dot: 'bg-success' },
}

function OpportunityCard({ opportunity, overlay = false, onOpen }: { opportunity: Opportunity; overlay?: boolean; onOpen?: (opportunity: Opportunity) => void }) {
  const value = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(opportunity.estimatedValue)
  const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(opportunity.openingDate))

  const content = (
    <article className={cn('relative rounded-lg border bg-card p-2 shadow-xs transition-[border-color,box-shadow] focus-within:border-brand/30 sm:rounded-xl sm:p-4', !overlay && 'hover:shadow-sm')}>
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <Badge variant="outline" className="h-5 max-w-[80%] truncate px-1.5 text-[9px] sm:h-auto sm:px-2 sm:text-xs">{opportunity.modality}</Badge>
        {!overlay && (
          <KanbanItemHandle>
            <button type="button" className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-7" aria-label={`Arrastar ${opportunity.title}`}>
              <GripVertical className="size-3.5 sm:size-4" aria-hidden="true" />
            </button>
          </KanbanItemHandle>
        )}
      </div>
      <button
        type="button"
        disabled={overlay}
        onClick={() => onOpen?.(opportunity)}
        data-opportunity-id={opportunity.id}
        className="mt-1.5 block w-full rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none sm:mt-2"
        aria-label={`Abrir prévia de ${opportunity.title}`}
      >
        <h3 className="line-clamp-2 text-xs font-semibold leading-snug sm:text-sm">{opportunity.title}</h3>
        <p className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground sm:mt-1 sm:text-xs">{opportunity.organization}</p>
        <span className="mt-2 grid grid-cols-2 gap-1 border-t pt-2 text-[9px] text-muted-foreground sm:mt-4 sm:block sm:space-y-2 sm:pt-3 sm:text-xs">
          <span className="flex min-w-0 items-center gap-1 sm:gap-2"><CircleDollarSign className="size-3 shrink-0 sm:size-3.5" /><span className="truncate">{value}</span></span>
          <span className="flex min-w-0 items-center gap-1 sm:gap-2"><CalendarClock className="size-3 shrink-0 sm:size-3.5" /><span className="truncate">{date}</span></span>
          <span className="hidden items-center gap-2 sm:flex"><MapPin className="size-3.5" />{opportunity.city} / {opportunity.state}</span>
        </span>
        <span className="mt-2 block rounded-md bg-secondary px-2 py-1.5 text-center text-[10px] font-medium text-secondary-foreground sm:mt-4 sm:px-3 sm:py-2 sm:text-xs">Visualizar edital</span>
      </button>
    </article>
  )

  return <KanbanItem value={opportunity.id}>{content}</KanbanItem>
}

function StageColumn({ stage, opportunities, overlay = false, onOpen }: { stage: OpportunityStage; opportunities: Opportunity[]; overlay?: boolean; onOpen?: (opportunity: Opportunity) => void }) {
  const meta = stageMeta[stage]
  return (
    <KanbanColumn value={stage} className="min-w-0 snap-start">
      <section className="flex min-h-96 flex-col rounded-xl border bg-muted/35 p-1.5 sm:min-h-120 sm:rounded-2xl sm:p-2">
        <header className="rounded-lg bg-card p-2.5 shadow-xs sm:rounded-xl sm:p-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className={cn('size-2 rounded-full', meta.dot)} />
            {meta.description}
          </div>
          <div className="mt-1 flex items-center justify-between">
            <h2 className="text-sm font-semibold">{meta.title}</h2>
            <Badge variant="secondary">{opportunities.length}</Badge>
          </div>
        </header>
        <KanbanColumnContent value={stage} className="mt-1.5 flex flex-1 flex-col gap-1.5 sm:mt-2 sm:gap-2.5">
          {opportunities.map((opportunity) => <OpportunityCard key={opportunity.id} opportunity={opportunity} overlay={overlay} onOpen={onOpen} />)}
          {!opportunities.length && !overlay && (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed p-3 text-center text-[10px] text-muted-foreground sm:rounded-xl sm:p-6 sm:text-xs">
              Arraste um edital para esta etapa
            </div>
          )}
        </KanbanColumnContent>
      </section>
    </KanbanColumn>
  )
}

export default function SavedOpportunitiesKanban() {
  const { pipeline, revision, hydrated: loaded } = useSavedOpportunitiesStore()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedListId, setSelectedListId] = useState<string | null>(null)
  const [view, setView] = useState<'list' | 'kanban'>('kanban')

  function updatePipeline(next: Record<string, Opportunity[]>) {
    const typed = next as OpportunityPipeline
    if (!writeOpportunityPipeline(typed, revision)) toast.error('O Kanban foi atualizado em outro lugar. Revise as colunas e tente novamente.')
  }

  function moveOpportunity(opportunityId: string, nextStage: OpportunityStage) {
    updatePipeline(moveOpportunityInPipeline(pipeline, opportunityId, nextStage))
  }

  const selectedOpportunity = useMemo(
    () => Object.values(pipeline).flat().find((item) => item.id === selectedId) ?? null,
    [pipeline, selectedId],
  )
  const selectedListOpportunity = useMemo(
    () => Object.values(pipeline).flat().find((item) => item.id === selectedListId) ?? null,
    [pipeline, selectedListId],
  )
  useEffect(() => subscribeToSavedOpportunities(() => {
    const savedIds = new Set(readAllSavedOpportunities().map((item) => item.id))
    if (selectedId && !savedIds.has(selectedId)) setSelectedId(null)
    if (selectedListId && !savedIds.has(selectedListId)) setSelectedListId(null)
  }), [selectedId, selectedListId])
  const selectedStage = selectedId
    ? (Object.entries(pipeline).find(([, items]) => items.some((item) => item.id === selectedId))?.[0] as OpportunityStage | undefined)
    : undefined
  const selectedListStage = selectedListId
    ? (Object.entries(pipeline).find(([, items]) => items.some((item) => item.id === selectedListId))?.[0] as OpportunityStage | undefined)
    : undefined

  const total = Object.values(pipeline).flat().length
  if (!loaded) return <div className="h-96 animate-pulse rounded-2xl bg-muted" />

  if (!total) {
    return (
      <div className="flex min-h-96 flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/20 px-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-secondary"><Bookmark className="size-5" /></span>
        <h2 className="mt-4 font-semibold">Nenhum edital salvo</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">Salve uma oportunidade para começar a organizar sua proposta neste Kanban.</p>
        <Button asChild className="mt-5"><Link href="/oportunidades">Explorar oportunidades</Link></Button>
      </div>
    )
  }

  return (
    <>
      <div className="mb-3 flex justify-end">
        <div className="inline-flex rounded-lg border bg-background p-0.5" role="group" aria-label="Visualização das oportunidades salvas">
          <Button type="button" size="sm" className="h-8 min-h-8! gap-1.5 px-2.5" variant={view === 'list' ? 'secondary' : 'ghost'} aria-pressed={view === 'list'} onClick={() => setView('list')}>
            <List className="size-4" aria-hidden="true" />
            Lista
          </Button>
          <Button type="button" size="sm" className="h-8 min-h-8! gap-1.5 px-2.5" variant={view === 'kanban' ? 'secondary' : 'ghost'} aria-pressed={view === 'kanban'} onClick={() => setView('kanban')}>
            <Columns3 className="size-4" aria-hidden="true" />
            Kanban
          </Button>
        </div>
      </div>
      {view === 'list' ? (
        <OpportunityList pipeline={pipeline} onOpen={(opportunity) => setSelectedListId(opportunity.id)} />
      ) : (
        <Kanban value={pipeline} onValueChange={updatePipeline} getItemValue={(item) => item.id} className="saved-kanban snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-4">
          <KanbanBoard className="saved-kanban-board grid w-max grid-flow-col gap-2 sm:min-w-216 sm:w-auto sm:grid-flow-row sm:grid-cols-3 sm:gap-3">
            {(Object.entries(pipeline) as [OpportunityStage, Opportunity[]][]).map(([stage, opportunities]) => (
              <StageColumn key={stage} stage={stage} opportunities={opportunities} onOpen={(opportunity) => setSelectedId(opportunity.id)} />
            ))}
          </KanbanBoard>
          <KanbanOverlay>
            {({ value, variant }) => {
              if (variant === 'column') return <StageColumn stage={String(value) as OpportunityStage} opportunities={pipeline[String(value) as OpportunityStage]} overlay />
              const opportunity = Object.values(pipeline).flat().find((item) => item.id === String(value))
              return opportunity ? <OpportunityCard opportunity={opportunity} overlay /> : null
            }}
          </KanbanOverlay>
        </Kanban>
      )}
      <KanbanOpportunityPreview
        opportunity={selectedOpportunity}
        stage={selectedStage}
        onClose={() => setSelectedId(null)}
        onStageChange={(stage) => selectedId && moveOpportunity(selectedId, stage)}
      />
      <OpportunityListDetails
        opportunity={selectedListOpportunity}
        stage={selectedListStage}
        onClose={() => setSelectedListId(null)}
        onStageChange={(stage) => selectedListId && moveOpportunity(selectedListId, stage)}
      />
    </>
  )
}

function OpportunityList({ pipeline, onOpen }: { pipeline: OpportunityPipeline; onOpen: (opportunity: Opportunity) => void }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {(Object.entries(pipeline) as [OpportunityStage, Opportunity[]][]).map(([stage, opportunities]) => {
        const meta = stageMeta[stage]
        return (
          <section key={stage} aria-labelledby={`saved-opportunities-${stage}`}>
            <header className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2.5 sm:px-4">
              <span className={cn('size-2 shrink-0 rounded-full', meta.dot)} aria-hidden="true" />
              <h2 id={`saved-opportunities-${stage}`} className="text-sm font-semibold">{meta.title}</h2>
              <Badge variant="secondary" className="ml-1 tabular-nums">{opportunities.length}</Badge>
            </header>
            {opportunities.length ? (
              <ul className="divide-y">
                {opportunities.map((opportunity) => {
                  const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(new Date(opportunity.openingDate))
                  return (
                    <li key={opportunity.id}>
                      <button type="button" onClick={() => onOpen(opportunity)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-3 text-left transition-colors hover:bg-muted/40 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:grid-cols-[minmax(0,1fr)_10rem_7rem] sm:px-4">
                        <span className="flex min-w-0 items-center gap-2">
                          <Bookmark className="size-4 shrink-0 text-brand" aria-hidden="true" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{opportunity.title}</span>
                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">{opportunity.organization} · {opportunity.city}/{opportunity.state}</span>
                          </span>
                        </span>
                        <Badge variant="outline" className="hidden max-w-40 truncate font-normal sm:inline-flex">{opportunity.modality}</Badge>
                        <time dateTime={opportunity.openingDate} className="col-start-2 row-start-1 text-xs tabular-nums text-muted-foreground sm:col-auto sm:row-auto">{date}</time>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="px-4 py-3 text-sm text-muted-foreground">Nenhuma oportunidade nesta etapa.</p>
            )}
          </section>
        )
      })}
    </div>
  )
}
