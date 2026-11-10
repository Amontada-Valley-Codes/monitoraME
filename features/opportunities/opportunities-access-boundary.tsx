'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { isPublicOpportunitiesPath } from './access';
import { OpportunityShell } from './components/opportunity-sidebar';
import { OpportunityAccessGate } from './components/opportunity-access-gate';
import { OpportunityDemoProvider } from './notification-context';

export function OpportunitiesAccessBoundary({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const content = <OpportunityDemoProvider><OpportunityShell>{children}</OpportunityShell></OpportunityDemoProvider>;

  if (isPublicOpportunitiesPath(pathname)) return content;

  return <OpportunityAccessGate>{content}</OpportunityAccessGate>;
}
