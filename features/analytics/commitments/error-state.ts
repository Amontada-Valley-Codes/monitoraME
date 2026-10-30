export type CommitmentErrorContent = {
  title: string;
  description: string;
  action: string;
  href: string | null;
};

export function getCommitmentErrorContent(status: number, message: string, code?: string): CommitmentErrorContent {
  if (status === 0) return { title: 'Sem conexão', description: 'Verifique sua conexão e tente novamente.', action: 'Tentar novamente', href: null };
  if (status === 401) return { title: 'Sua sessão expirou', description: 'Entre novamente para continuar.', action: 'Entrar', href: '/login' };
  if (status === 403) return { title: 'Cadastro necessário', description: 'Conclua o cadastro da sua conta para consultar as despesas.', action: 'Concluir cadastro', href: '/onboarding/complete' };
  if (status === 422 && code === 'INVALID_SORT_FIELD') return { title: 'Ordenação inválida', description: message, action: 'Revisar filtros', href: null };
  if (status === 422 && code && code !== 'INVALID_DATE' && code !== 'INVALID_DATE_RANGE') return { title: 'Filtros inválidos', description: message, action: 'Revisar filtros', href: null };
  if (status === 422) return { title: 'Período inválido', description: message, action: 'Revisar filtros', href: null };
  if (status === 503) return { title: 'Serviço indisponível', description: 'A consulta aos dados públicos está temporariamente indisponível.', action: 'Tentar novamente', href: null };
  return { title: 'Não foi possível carregar os dados', description: message, action: 'Tentar novamente', href: null };
}

export function getCommitmentViewState(
  loading: boolean,
  hasError: boolean,
  itemCount: number,
): 'loading' | 'error' | 'empty' | 'ready' {
  if (loading) return 'loading';
  if (hasError) return 'error';
  return itemCount === 0 ? 'empty' : 'ready';
}

