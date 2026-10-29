"use client";

import { Bookmark, BookmarkX } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { removeSavedOpportunity, saveOpportunity } from "../saved-opportunities";
import type { Opportunity } from "../types";
import { useSavedOpportunitiesStore } from "../use-saved-opportunities-store";

export function SaveOpportunityButton({
  opportunity,
  compact = false,
  className,
  onSavedChange,
}: {
  opportunity: Opportunity;
  compact?: boolean;
  className?: string;
  onSavedChange?: (saved: boolean) => void;
}) {
  const { opportunities, hydrated } = useSavedOpportunitiesStore();
  const saved = opportunities.some((item) => item.id === opportunity.id);

  function handleToggleSaved() {
    const result = saved ? removeSavedOpportunity(opportunity.id) : saveOpportunity(opportunity);
    if (result === "error") {
      toast.error(`Não foi possível ${saved ? "remover" : "salvar"} o edital. Tente novamente.`);
      return;
    }
    if (result === "saved") toast.success("Edital salvo e sincronizado com calendário e Kanban.");
    if (result === "removed") toast.success("Edital removido dos salvos.");
    if (result === "saved") onSavedChange?.(true);
    if (result === "removed") onSavedChange?.(false);
  }

  return (
    <Button
      type="button"
      variant={compact ? "ghost" : "outline"}
      size={compact ? "icon-sm" : "default"}
      className={cn(compact && "size-11", saved && "text-primary", className)}
      aria-label={compact ? (saved ? "Remover edital dos salvos" : "Salvar edital") : undefined}
      onClick={handleToggleSaved}
      disabled={!hydrated}
    >
      {saved ? <BookmarkX className="size-4" /> : <Bookmark className="size-4" />}
      {!compact && (saved ? "Remover dos salvos" : "Salvar edital")}
    </Button>
  );
}
