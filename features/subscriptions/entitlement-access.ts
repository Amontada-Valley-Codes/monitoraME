import { hasEntitlement } from './profiles';
import type { CurrentSubscription, Entitlement } from './types';

export type EntitlementAccess = 'loading' | 'granted' | 'locked' | 'error';

type EntitlementAccessInput = {
  sessionStatus: 'loading' | 'anonymous' | 'authenticated';
  accountRole: string | null;
  subscription: CurrentSubscription | null;
  subscriptionLoading: boolean;
  subscriptionError: boolean;
};

/**
 * Decide o que a interface mostra numa área paga. Serve só para orientar a navegação:
 * o backend continua validando a permissão em cada operação.
 */
export function resolveEntitlementAccess(input: EntitlementAccessInput, entitlement: Entitlement): EntitlementAccess {
  if (input.sessionStatus === 'loading') return 'loading';
  if (input.sessionStatus === 'authenticated' && input.accountRole === 'ADMIN') return 'granted';
  if (input.subscriptionLoading) return 'loading';
  if (hasEntitlement(input.subscription, entitlement)) return 'granted';
  return input.subscriptionError ? 'error' : 'locked';
}
