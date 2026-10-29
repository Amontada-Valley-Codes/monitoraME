"use client";

import Link from "next/link";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { Bookmark, BookmarkX, CalendarClock, ExternalLink, FileSearch, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { toast } from "sonner";
import {
  SAVED_OPPORTUNITIES_HISTORY_EVENT,
  SAVED_OPPORTUNITIES_HISTORY_KEY,
  parseSavedOpportunityHistory,
  synchronizeSavedOpportunityHistory,
  type SavedOpportunityHistoryEntry,
} from "@/features/opportunities/saved-opportunities";

const EMPTY_HISTORY = "[]";
const TIME_ZONE = "America/Sao_Paulo";

function subscribeToHistory(onStoreChange: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SAVED_OPPORTUNITIES_HISTORY_KEY) onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(SAVED_OPPORTUNITIES_HISTORY_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SAVED_OPPORTUNITIES_HISTORY_EVENT, onStoreChange);
  };
}

function getHistorySnapshot() {
  try {
    return localStorage.getItem(SAVED_OPPORTUNITIES_HISTORY_KEY) ?? EMPTY_HISTORY;
  } catch {
    return EMPTY_HISTORY;
  }
}

function dayKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function groupLabel(savedAt: string) {
  const date = new Date(savedAt);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (dayKey(date) === dayKey(today)) return "Hoje";
  if (dayKey(date) === dayKey(yesterday)) return "Ontem";

  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatSavedAt(savedAt: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(savedAt));
}

export function SavedOpportunitiesHistory() {
  const rawHistory = useSyncExternalStore(subscribeToHistory, getHistorySnapshot, () => EMPTY_HISTORY);
  const history = useMemo(() => parseSavedOpportunityHistory(rawHistory), [rawHistory]);

  useEffect(() => {
    if (!synchronizeSavedOpportunityHistory()) {
      toast.error("Não foi possível recuperar os editais já salvos neste navegador.");
    }
  }, []);

  const groupedHistory = useMemo(() => {
    const sorted = [...history].sort((left, right) => (
      new Date(right.saved_at).getTime() - new Date(left.saved_at).getTime()
    ));
    return sorted.reduce<Array<{ label: string; entries: SavedOpportunityHistoryEntry[] }>>((groups, entry) => {
      const label = groupLabel(entry.saved_at);
      const current = groups.find((group) => group.label === label);
      if (current) current.entries.push(entry);
      else groups.push({ label, entries: [entry] });
      return groups;
    }, []);
  }, [history]);

  return (
    <Card className="gap-0 overflow-hidden shadow-none">
      <CardHeader className="gap-3 border-b px-5 py-5 sm:flex sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
            <CalendarClock className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold">Histórico de atividades</h2>
            <CardDescription className="mt-1 max-w-2xl text-foreground/75">
              Acompanhe quando cada edital foi salvo ou removido da sua lista.
            </CardDescription>
          </div>
        </div>
        <Badge variant="secondary" className="w-fit">Registro neste navegador</Badge>
      </CardHeader>

      <CardContent className="px-5 py-5 sm:px-6">
        {history.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed bg-muted/25 px-6 py-10 text-center">
            <span className="grid size-11 place-items-center rounded-xl bg-background text-foreground/75 shadow-sm">
              <FileSearch className="size-5" />
            </span>
            <h3 className="mt-4 text-sm font-semibold">Nenhum edital salvo no histórico</h3>
            <p className="mt-1 max-w-md text-sm leading-6 text-foreground/75">
              Ao salvar um edital, a data e a hora aparecerão aqui. Este histórico demonstrativo fica somente neste navegador.
            </p>
            <Button asChild className="mt-5">
              <Link href="/oportunidades">Encontrar oportunidades</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-7">
            {groupedHistory.map((group) => (
              <section key={group.label} aria-labelledby={`history-${group.entries[0].id}`}>
                <h3 id={`history-${group.entries[0].id}`} className="mb-3 text-sm font-semibold capitalize">
                  {group.label}
                </h3>
                <ol className="w-full" aria-label={`Atividades com editais: ${group.label}`}>
                  {group.entries.map(({ id, saved_at, saved_at_source, action = "saved", opportunity }) => (
                    <li key={id} className="group grid w-full grid-cols-[2rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[2.25rem_minmax(0,1fr)] sm:gap-x-4">
                      <div className="relative flex justify-center" aria-hidden="true">
                        <span className="absolute bottom-0 top-6 w-px bg-border group-last:hidden" />
                        <span className={`relative z-10 grid size-6 place-items-center rounded-full text-primary-foreground ring-4 ring-card ${action === "removed" ? "bg-destructive" : "bg-primary"}`}>
                          {action === "removed" ? <BookmarkX className="size-3" /> : <Bookmark className="size-3" />}
                        </span>
                      </div>
                      <article className="mb-5 min-w-0 border-b pb-5 group-last:mb-0 group-last:border-b-0 group-last:pb-0">
                        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <p className="text-xs text-foreground/75">
                              {action === "removed"
                                ? "Você removeu este edital dos salvos em "
                                : saved_at_source === "recovered"
                                  ? "Edital já estava salvo · recuperado em "
                                  : "Você salvou este edital em "}
                              <time dateTime={saved_at} className="font-medium text-foreground">{formatSavedAt(saved_at)}</time>
                            </p>
                            <h4 className="mt-1.5 text-sm font-semibold leading-5 text-foreground sm:text-[0.9375rem]">{opportunity.title}</h4>
                            <p className="mt-1 text-sm text-foreground/75">{opportunity.organization}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/75">
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="size-3.5" aria-hidden="true" />
                                {opportunity.city}/{opportunity.state}
                              </span>
                              <span>{opportunity.modality}</span>
                              <span>Fonte: {opportunity.source}</span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 sm:pt-0.5">
                            <Button asChild variant="ghost" size="sm">
                              <Link href={`/oportunidades/${opportunity.id}`}>Ver detalhes</Link>
                            </Button>
                            {opportunity.officialUrl && (
                              <Button asChild variant="ghost" size="icon" className="size-11">
                                <a href={opportunity.officialUrl} target="_blank" rel="noreferrer" aria-label={`Abrir publicação oficial de ${opportunity.title}`}>
                                  <ExternalLink className="size-4" />
                                </a>
                              </Button>
                            )}
                          </div>
                        </div>
                      </article>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
