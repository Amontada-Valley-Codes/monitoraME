'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Opportunity } from '../types';
import { Bookmark, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ApiClientError } from '@/lib/http/api-client';
import { saveMatch } from '../opportunities-api';
import { hasOpportunityPermission } from '../access-policy';
import { useOpportunityAccess } from '../use-opportunity-access';
import { cn } from '@/lib/utils';
import { useSession } from '@/shared/auth/session-context';

export function SaveOpportunityButton({ procurementId, opportunity, compact = false, className, onSavedChange }: {
  procurementId?: string;
  opportunity?: Opportunity;
  compact?: boolean;
  className?: string;
  onSavedChange?: (saved: boolean) => void;
}) {
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const { status } = useSession();
  const { access, isLoading } = useOpportunityAccess(status === 'authenticated');
  const canSave = hasOpportunityPermission(access, 'OPPORTUNITIES_SAVE');
  const id = procurementId ?? opportunity?.id;

  const handleSave = async () => {
    setSaving(true);
    try {
      if (!id) throw new Error('Oportunidade sem identificador.');
      const result = await saveMatch(id);
      await queryClient.invalidateQueries({ queryKey: ['opportunities', 'saved'] });
      toast.success(result.created ? 'Oportunidade salva na carteira.' : 'Esta oportunidade já está na carteira.');
      onSavedChange?.(true);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 402) toast.error('A assinatura da empresa não inclui salvamento na carteira.');
      else if (error instanceof ApiClientError && error.status === 403) toast.error('Seu perfil não tem permissão para salvar oportunidades.');
      else if (error instanceof ApiClientError && error.status === 409) toast.error('O estado da oportunidade mudou. Atualize a tela e tente novamente.');
      else toast.error('Não foi possível salvar a oportunidade. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return <Button type="button" variant={compact ? 'ghost' : 'outline'} size={compact ? 'icon-sm' : 'sm'} className={cn(compact && 'size-11', className)} aria-label={compact ? 'Salvar oportunidade na carteira' : undefined} onClick={() => void handleSave()} disabled={isLoading || !canSave || saving || !id} title={!canSave ? 'Seu perfil não pode salvar oportunidades.' : undefined}>
    {saving ? <Loader2 className="animate-spin" /> : <Bookmark />}
    {!compact && 'Salvar na carteira'}
  </Button>;
}
