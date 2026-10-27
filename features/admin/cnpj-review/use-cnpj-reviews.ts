'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { getAccessRequestErrorMessage } from '../access-requests/access-requests.service';
import { apiCnpjReviewRepository, createDemoCnpjReviewRepository, type CnpjReviewRepository } from './cnpj-review.service';
import { CnpjReviewRuleError } from './rules';
import type { CnpjCardReview, RevokeAccessPayload, VerificationPayload } from './types';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; reviews: CnpjCardReview[]; source: 'api' | 'demo' };

export function useCnpjReviews(reviewerName: string) {
  const demo = useMemo(() => createDemoCnpjReviewRepository(reviewerName), [reviewerName]);
  const repository = useRef<CnpjReviewRepository>(apiCnpjReviewRepository);
  const [state, setState] = useState<State>({ status: 'loading' });
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(async (notify: boolean) => {
    setState({ status: 'loading' });
    try {
      const reviews = await apiCnpjReviewRepository.listReviews();
      repository.current = apiCnpjReviewRepository;
      setState({ status: 'ready', reviews, source: 'api' });
      if (notify) toast.success('Fila sincronizada com a API.');
    } catch {
      try {
        const reviews = await demo.listReviews();
        repository.current = demo;
        setState({ status: 'ready', reviews, source: 'demo' });
        if (notify) toast.info('API indisponível. Exibindo dados demonstrativos.');
      } catch {
        setState({ status: 'error' });
      }
    }
  }, [demo]);

  useEffect(() => {
    // Sincronização inicial com a API externa.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(false);
  }, [load]);

  const replace = (review: CnpjCardReview) =>
    setState((current) => (current.status === 'ready' ? { ...current, reviews: current.reviews.map((item) => (item.id === review.id ? review : item)) } : current));

  /** Operações sensíveis: a fila só muda depois da confirmação do servidor. */
  const run = async (review: CnpjCardReview, action: () => Promise<CnpjCardReview>, success: string) => {
    setPendingId(review.id);
    try {
      replace(await action());
      toast.success(success);
      return true;
    } catch (error) {
      toast.error(error instanceof CnpjReviewRuleError ? error.message : getAccessRequestErrorMessage(error, 'Não foi possível concluir a operação. Nada foi alterado.'));
      return false;
    } finally {
      setPendingId(null);
    }
  };

  const verify = (review: CnpjCardReview, payload: VerificationPayload) =>
    run(review, () => repository.current.recordVerification(review, payload), payload.result === 'validated' ? 'Cartão CNPJ validado.' : 'Divergência registrada no histórico.');

  const revoke = (review: CnpjCardReview, payload: RevokeAccessPayload) =>
    run(review, () => repository.current.revokeAccess(review, payload), `Acesso de ${review.company_name} revogado. As sessões serão encerradas na próxima sincronização.`);

  /** Abre o documento por link temporário, sem armazená-lo na interface. */
  const openDocument = async (review: CnpjCardReview) => {
    try {
      const link = await repository.current.getDocumentLink(review);
      if (!link) {
        toast.info('No ambiente demonstrativo não há arquivo real para exibir.');
        return;
      }
      window.open(link.url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      toast.error(getAccessRequestErrorMessage(error, 'Não foi possível abrir o cartão CNPJ.'));
    }
  };

  return { state, pendingId, reload: () => load(true), verify, revoke, openDocument };
}
