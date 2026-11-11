'use client';

import { useId } from 'react';
import { MicIcon, SearchIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type InputSearchIconDemoProps = {
  value: string;
  onValueChange: (value: string) => void;
  onVoiceClick: () => void;
  onCloseClick: () => void;
  placeholder?: string;
  voiceDisabled?: boolean;
  voiceActive?: boolean;
  className?: string;
};

export function InputSearchIconDemo({
  value,
  onValueChange,
  onVoiceClick,
  onCloseClick,
  placeholder = 'Buscar…',
  voiceDisabled = false,
  voiceActive = false,
  className,
}: InputSearchIconDemoProps) {
  const id = useId();

  return (
    <div className={cn('w-full space-y-2', className)}>
      <Label htmlFor={id} className="sr-only">Pesquisa rápida</Label>
      <InputGroup className="h-10 rounded-lg border-0 bg-transparent shadow-none focus-within:border-0 focus-within:ring-0 has-[[data-slot=input-group-control]:focus-visible]:border-0 has-[[data-slot=input-group-control]:focus-visible]:ring-0">
        <InputGroupAddon className="pl-3">
          <SearchIcon className="size-4 text-[color:var(--icon-accent,var(--primary))]" aria-hidden="true" />
          <span className="sr-only">Pesquisar</span>
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          type="search"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          aria-label="Pesquisar páginas e funcionalidades"
          className="h-10 border-0 bg-transparent text-sm shadow-none outline-none ring-0 focus-visible:border-0 focus-visible:ring-0 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none [&::-webkit-search-results-button]:appearance-none [&::-webkit-search-results-decoration]:appearance-none"
        />
        <InputGroupAddon align="inline-end" className="gap-0 pr-1.5">
          <Button type="button" variant="ghost" size="icon" className={cn('size-8 rounded-md hover:bg-[color-mix(in_oklab,var(--primary)_12%,transparent)]', voiceActive && 'bg-[color-mix(in_oklab,var(--primary)_12%,transparent)]')} onClick={onVoiceClick} disabled={voiceDisabled} aria-label={voiceActive ? 'Parar busca por voz' : 'Buscar por voz'} aria-pressed={voiceActive} title={voiceDisabled ? 'Busca por voz indisponível neste navegador' : undefined}>
            <MicIcon className="size-4" style={{ color: voiceActive ? 'var(--icon-active,var(--primary))' : 'var(--icon-accent,var(--primary))' }} aria-hidden="true" /><span className="sr-only">Buscar por voz</span>
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-8 rounded-md" onClick={onCloseClick} aria-label="Fechar pesquisa">
            <XIcon className="size-4" style={{ color: 'var(--icon-accent,var(--primary))' }} aria-hidden="true" />
          </Button>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}

export default InputSearchIconDemo;
