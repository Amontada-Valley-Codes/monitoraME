'use client';

import { ArrowLeftRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export function ChartSwitchButton({
  nextView,
  onClick,
  disabled = false,
}: {
  nextView: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          aria-label={`Alternar para ${nextView}`}
          className="size-9"
          disabled={disabled}
          onClick={onClick}
          variant="outline"
        >
          <ArrowLeftRight aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Alternar visualização</TooltipContent>
    </Tooltip>
  );
}
