'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Opportunity } from '../types';
import { Bookmark, BookmarkCheck, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ApiClientError } from '@/lib/http/api-client';
import { getAllActiveSavedOpportunityIds, removeMatch, saveMatch } from '../opportunities-api';
import { hasOpportunityPermission } from '../access-policy';
import { useOpportunityAccess } from '../use-opportunity-access';
import { cn } from '@/lib/utils';
import { useSession } from '@/shared/auth/session-context';

const SAVED_IDS_KEY = ['opportunities', 'saved', 'active-ids'] as const;
const INVALIDATED_KEYS = [
  ['opportunities', 'saved'],
  ['opportunities', 'board'],
  ['opportunities', 'list'],
  ['opportunities', 'calendar'],
  ['opportunities', 'history'],
] as const;

export function SaveOpportunityButton({ procurementId, opportunity, compact = false, disableSaveAfterDeadline = false, className, onSavedChange }: {
  procurementId?: string;
  opportunity?: Opportunity;
  compact?: boolean;
  disableSaveAfterDeadline?: boolean;
  className?: string;
  onSavedChange?: (saved: boolean) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [currentTime, setCurrentTime] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { status } = useSession();
  const { access, isLoading } = useOpportunityAccess(status === 'authenticated');
  const canRead = hasOpportunityPermission(access, 'OPPORTUNITIES_READ');
  const canSave = hasOpportunityPermission(access, 'OPPORTUNITIES_SAVE');
  const canArchive = hasOpportunityPermission(access, 'OPPORTUNITIES_ARCHIVE');
  const id = procurementId ?? opportunity?.id;
  const savedQuery = useQuery({
    queryKey: SAVED_IDS_KEY,
    queryFn: getAllActiveSavedOpportunityIds,
    enabled: status === 'authenticated' && canRead,
    retry: false,
    staleTime: 0,
  });
  const saved = Boolean(id && savedQuery.data?.includes(id));
  const deadline = opportunity?.closingDate ? Date.parse(opportunity.closingDate) : NaN;
  const deadlinePassed = disableSaveAfterDeadline && (!Number.isFinite(deadline) || currentTime === null || deadline <= currentTime);

  useEffect(() => {
    if (!disableSaveAfterDeadline) return;
    const updateTime = () => setCurrentTime(Date.now());
    const initialTimer = window.setTimeout(updateTime, 0);
    const interval = window.setInterval(updateTime, 30_000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [disableSaveAfterDeadline]);

  useEffect(() => {
    if (savedQuery.isError) {
      toast.error('Não foi possível carregar o estado da carteira. Tente novamente.', { id: 'saved-opportunity-load-error' });
    }
  }, [savedQuery.isError]);

  const refreshPortfolio = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: SAVED_IDS_KEY }),
      ...INVALIDATED_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    ]);
  };

  const handleToggle = async () => {
    if (status !== 'authenticated') {
      toast.error('Entre na sua conta para salvar editais na carteira.');
      return;
    }
    if (savedQuery.isError) {
      await savedQuery.refetch();
      return;
    }
    if (!id) return;
    if (!saved && disableSaveAfterDeadline && (!Number.isFinite(deadline) || deadline <= Date.now())) return;
    setSaving(true);
    try {
      if (saved) {
        await removeMatch(id);
        await refreshPortfolio();
        toast.success('Edital removido da carteira.');
        onSavedChange?.(false);
      } else {
        const result = await saveMatch(id);
        await refreshPortfolio();
        toast.success(result.created || result.restored ? 'Edital salvo na carteira.' : 'Este edital já está na carteira.');
        onSavedChange?.(true);
      }
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 401) toast.error('Sua sessão expirou. Entre novamente.');
      else if (error instanceof ApiClientError && error.status === 402) toast.error('A assinatura da empresa não inclui a carteira de oportunidades.');
      else if (error instanceof ApiClientError && error.status === 403) toast.error(saved ? 'Seu perfil não tem permissão para remover editais.' : 'Seu perfil não tem permissão para salvar editais.');
      else if (error instanceof ApiClientError && error.status === 404 && saved) toast.error('O edital não foi encontrado na carteira. Atualize a página.');
      else if (error instanceof ApiClientError && error.status === 404) toast.error('O backend conectado não encontrou a rota ou o edital PNCP para salvar.');
      else toast.error(saved ? 'Não foi possível remover o edital. Tente novamente.' : 'Não foi possível salvar o edital. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const label = savedQuery.isError ? 'Tentar carregar carteira' : saved ? 'Edital salvo' : deadlinePassed ? 'Prazo encerrado ou indisponível para salvar' : 'Salvar edital';
  const permissionDenied = status === 'authenticated' && !isLoading && !(saved ? canArchive : canSave);
  const disabled = status === 'loading' || isLoading || savedQuery.isLoading || saving || !id || permissionDenied || (!saved && deadlinePassed);
  return <Button
    type="button"
    variant={saved ? 'secondary' : compact ? 'ghost' : 'outline'}
    size={compact ? 'icon-sm' : 'sm'}
    className={cn(compact && 'size-11', saved && compact && 'bg-primary/10 text-primary hover:bg-primary/15', !saved && compact && 'text-foreground hover:bg-muted', className)}
    aria-label={label}
    aria-pressed={saved}
    onClick={() => void handleToggle()}
    disabled={disabled}
    title={permissionDenied ? 'Seu perfil não tem permissão para esta ação.' : !saved && deadlinePassed ? 'Prazo de proposta encerrado ou indisponível.' : label}
  >
    {saving || savedQuery.isLoading ? <Loader2 className="animate-spin" /> : saved ? <BookmarkCheck /> : <Bookmark />}
    {!compact && label}
  </Button>;
}
