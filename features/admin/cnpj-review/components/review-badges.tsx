import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { accessStateLabel, paymentStatusLabel, verificationStatusLabel } from '../rules';
import type { CompanyAccessState, PaymentStatus, VerificationStatus } from '../types';

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        status === 'awaiting_review' && 'bg-warning-soft text-warning',
        status === 'validated' && 'bg-success-soft text-success',
        status === 'rejected' && 'bg-destructive/10 text-destructive',
        status === 'access_revoked' && 'bg-destructive text-white',
      )}
    >
      {verificationStatusLabel[status]}
    </Badge>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus | null }) {
  if (!status) return <Badge variant="outline" className="text-muted-foreground">Pagamento não informado</Badge>;
  return (
    <Badge variant="outline" className={cn(status === 'confirmed' && 'border-success/30 text-success', status === 'failed' && 'border-destructive/30 text-destructive')}>
      {paymentStatusLabel[status]}
    </Badge>
  );
}

export function AccessBadge({ status }: { status: CompanyAccessState }) {
  return (
    <Badge variant="outline" className={cn(status === 'active' && 'border-primary/30 text-primary', status === 'revoked' && 'border-destructive/30 text-destructive', status === 'unknown' && 'text-muted-foreground')}>
      {accessStateLabel[status]}
    </Badge>
  );
}
