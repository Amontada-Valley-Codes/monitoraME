'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { apiCnpjReviewRepository, CnpjReviewApiError, createDemoCnpjReviewRepository, type CnpjReviewRepository } from './cnpj-review.service';
import { CnpjReviewRuleError } from './rules';
import type { CnpjCardDocument, CnpjCardReview, RevertRevocationPayload, RevokeAccessPayload, ValidatePayload } from './types';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; reviews: CnpjCardReview[]; source: 'api' | 'demo' };

/**
 * Na sessão demonstrativa (desenvolvimento, sem login real) as rotas protegidas respondem 401:
 * nesse caso a fila usa os dados demonstrativos. Com sessão real, 401/403 bloqueiam a tela.
 */
export function useCnpjReviews(reviewerName: string, demoSession: boolean) {
  const demo = useMemo(() => createDemoCnpjReviewRepository(reviewerName), [reviewerName]);
  const repository = useRef<CnpjReviewRepository>(apiCnpjReviewRepository);
  const [state, setState] = useState<State>({ status: 'loading' });
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [viewingDocument, setViewingDocument] = useState<CnpjCardDocument | null>(null);

  const load = useCallback(async (notify: boolean) => {
    setState({ status: 'loading' });
    try {
      const reviews = await apiCnpjReviewRepository.listReviews();
      repository.current = apiCnpjReviewRepository;
      setState({ status: 'ready', reviews, source: 'api' });
      if (notify) toast.success('Fila sincronizada com a API.');
    } catch (error) {
      if (!demoSession) {
        setState({ status: 'error', message: error instanceof CnpjReviewApiError ? error.message : 'Não foi possível carregar as solicitações de acesso.' });
        return;
      }
      repository.current = demo;
      setState({ status: 'ready', reviews: await demo.listReviews(), source: 'demo' });
      if (notify) toast.info('API indisponível. Exibindo dados demonstrativos.');
    }
  }, [demo, demoSession]);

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
      const known = error instanceof CnpjReviewRuleError || error instanceof CnpjReviewApiError;
      toast.error(known ? error.message : 'Não foi possível concluir a operação. Nada foi alterado.');
      return false;
    } finally {
      setPendingId(null);
    }
  };

  return {
    state,
    pendingId,
    viewingDocument,
    closeDocument: () => setViewingDocument(null), 
    reload: () => load(true),
    validate: (review: CnpjCardReview, payload: ValidatePayload) => run(review, () => repository.current.validate(review, payload), 'Cartão CNPJ validado.'),
    revoke: (review: CnpjCardReview, payload: RevokeAccessPayload) =>
      run(review, () => repository.current.revoke(review, payload), `Acesso de ${review.company_name} revogado. As permissões são atualizadas na próxima sincronização da sessão.`),
    revert: (review: CnpjCardReview, payload: RevertRevocationPayload) => run(review, () => repository.current.revert(review, payload), 'Revogação revertida.'),
    /** Abre o documento pelo link fornecido pela API, sem armazená-lo na interface. */
    openDocument(review: CnpjCardReview, document: CnpjCardDocument) {
      const url = document.url;
      if (!url) {
        toast.info('No ambiente demonstrativo não há arquivo real para exibir.');
        return;
      }
      setViewingDocument(document);
    },
  };
}
