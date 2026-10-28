import type { ComponentProps, ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';

function OpportunityPage({ className, ...props }: ComponentProps<'main'>) {
  return (
    <main
      data-slot="opportunity-page"
      className={cn('min-h-[calc(100svh-var(--header-height))] min-w-0 flex-1 bg-muted/20', className)}
      {...props}
    />
  );
}

function OpportunityPageHeader({
  title,
  description,
  actions,
  className,
  ...props
}: ComponentProps<'header'> & { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header
      data-slot="opportunity-page-header"
      className={cn('mx-auto mb-6 flex max-w-[1480px] items-center gap-4', className)}
      {...props}
    >
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground sm:text-base">{description}</p>}
      </div>
      {actions && <div data-slot="opportunity-page-header-actions" className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

function OpportunityPageContent({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="opportunity-page-content" className={cn('mx-auto max-w-[1480px]', className)} {...props} />;
}

function OpportunitySurface({ className, ...props }: ComponentProps<typeof Card>) {
  return <Card data-slot="opportunity-surface" className={cn('min-w-0 gap-0 overflow-hidden py-0 shadow-sm', className)} {...props} />;
}

function OpportunityToolbar({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="opportunity-toolbar"
      className={cn('flex flex-wrap items-end gap-3 border-b bg-card px-4 py-3', className)}
      {...props}
    />
  );
}

type DemoControlProps = Omit<ComponentProps<typeof NativeSelect>, 'onChange'> & {
  label: string;
  options: readonly (readonly [string, string])[];
  onValueChange: (value: string) => void;
};

function OpportunityDemoControl({ label, options, onValueChange, className, ...props }: DemoControlProps) {
  return (
    <label data-slot="opportunity-demo-control" className="text-xs text-muted-foreground">
      {label}
      <NativeSelect
        className={cn('mt-1 h-9 min-w-40', className)}
        onChange={(event) => onValueChange(event.target.value)}
        {...props}
      >
        {options.map(([value, optionLabel]) => <NativeSelectOption key={value} value={value}>{optionLabel}</NativeSelectOption>)}
      </NativeSelect>
    </label>
  );
}

function OpportunityDemoNotice({ children, className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="opportunity-demo-notice"
      className={cn('text-center text-xs text-muted-foreground', className)}
      {...props}
    >
      {children ?? 'Ambiente demonstrativo · dados não oficiais'}
    </p>
  );
}

function OpportunityPagination({
  page,
  total,
  onPageChange,
  summary,
  className,
}: {
  page: number;
  total: number;
  onPageChange: (page: number) => void;
  summary?: ReactNode;
  className?: string;
}) {
  return (
    <nav
      data-slot="opportunity-pagination"
      aria-label="Paginação"
      className={cn('flex items-center justify-center gap-2 border-t px-4 py-3', className)}
    >
      <Button size="icon-sm" variant="ghost" disabled={page === 1} onClick={() => onPageChange(page - 1)}>
        <ChevronLeft />
        <span className="sr-only">Página anterior</span>
      </Button>
      {Array.from({ length: total }, (_, index) => (
        <Button key={index} size="icon-sm" variant={page === index + 1 ? 'default' : 'ghost'} onClick={() => onPageChange(index + 1)}>
          {index + 1}
        </Button>
      ))}
      <Button size="icon-sm" variant="ghost" disabled={page === total} onClick={() => onPageChange(page + 1)}>
        <ChevronRight />
        <span className="sr-only">Próxima página</span>
      </Button>
      {summary && <span className="ml-auto hidden text-xs text-muted-foreground sm:block">{summary}</span>}
    </nav>
  );
}

export {
  OpportunityDemoControl,
  OpportunityDemoNotice,
  OpportunityPage,
  OpportunityPageContent,
  OpportunityPageHeader,
  OpportunityPagination,
  OpportunitySurface,
  OpportunityToolbar,
};
