import type { ReactNode } from 'react';
import { SubscriptionShell } from '@/features/subscriptions/components/subscription-shell';

// The shell reads the session per request and may replace its children (incomplete account),
// so descendant segments cannot always be rendered during instant-navigation validation.
export const instant = false;

export default function SubscriptionLayout({ children }: { children: ReactNode }) {
  return <SubscriptionShell>{children}</SubscriptionShell>;
}
