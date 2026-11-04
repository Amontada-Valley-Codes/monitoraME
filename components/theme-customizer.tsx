'use client';

import { Check, Laptop, Moon, Sun, X } from 'lucide-react';

import { useTheme, type AccentTheme, type Theme } from '@/components/theme-provider';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const APPEARANCE_OPTIONS: Array<{ value: Theme; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Automático', icon: Laptop },
];

const ACCENT_OPTIONS: Array<{ value: AccentTheme; label: string; color: string }> = [
  { value: 'blue', label: 'Azul MonitoraME', color: '#2058b7' },
  { value: 'violet', label: 'Violeta', color: '#7c3aed' },
  { value: 'teal', label: 'Azul-petróleo', color: '#0f766e' },
  { value: 'pink', label: 'Rosa', color: '#db2777' },
  { value: 'orange', label: 'Laranja', color: '#c2410c' },
  { value: 'indigo', label: 'Anil', color: '#4f46e5' },
  { value: 'mint', label: 'Menta', color: '#059669' },
  { value: 'bronze', label: 'Bronze', color: '#9a5b35' },
  { value: 'graphite', label: 'Grafite', color: '#475569' },
];

export function ThemeCustomizerDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-0 sm:max-w-2xl" overlayClassName="bg-foreground/45 backdrop-blur-sm dark:bg-background/75">
        <DialogClose render={<Button variant="ghost" size="icon-sm" className="absolute right-3 top-3 z-10" aria-label="Fechar personalização" />}>
          <X aria-hidden />
        </DialogClose>
        <DialogHeader className="border-b px-5 py-5 pr-14 sm:px-6">
          <DialogTitle className="text-xl font-semibold">Personalizar</DialogTitle>
          <DialogDescription>Escolha como o MonitoraME aparece para você.</DialogDescription>
        </DialogHeader>
        <ThemeCustomizer className="px-5 pb-6 sm:px-6" />
      </DialogContent>
    </Dialog>
  );
}

export function ThemeCustomizer({ className }: { className?: string }) {
  const { theme, setTheme, accent, setAccent } = useTheme();

  return <div className={cn('space-y-7', className)}>
    <fieldset>
      <legend className="mb-3 text-sm font-semibold">Aparência</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {APPEARANCE_OPTIONS.map((option) => <AppearanceOption key={option.value} option={option} selected={theme === option.value} onSelect={() => setTheme(option.value)} />)}
      </div>
    </fieldset>

    <fieldset>
      <legend className="mb-3 text-sm font-semibold">Cor de destaque</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {ACCENT_OPTIONS.map((option) => {
          const selected = accent === option.value;
          return <Button
            key={option.value}
            type="button"
            variant="outline"
            aria-pressed={selected}
            onClick={() => setAccent(option.value)}
            className={cn('h-auto min-h-12 justify-start gap-3 rounded-lg px-3 py-2 text-left', selected && 'border-primary bg-primary/10 text-foreground hover:bg-primary/15')}
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-md text-white shadow-sm" style={{ backgroundColor: option.color }} aria-hidden>{selected && <Check className="size-4" strokeWidth={3} />}</span>
            <span className="truncate">{option.label}</span>
          </Button>;
        })}
      </div>
    </fieldset>
  </div>;
}

function AppearanceOption({ option, selected, onSelect }: {
  option: (typeof APPEARANCE_OPTIONS)[number];
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = option.icon;
  return <Button type="button" variant="ghost" aria-pressed={selected} onClick={onSelect} className="group h-auto flex-col items-stretch gap-0 p-0 text-left hover:bg-transparent">
    <span className={cn('relative block h-24 overflow-hidden rounded-xl border-2 bg-muted p-2 transition-colors group-hover:border-primary/50 group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2', selected ? 'border-primary' : 'border-transparent')}>
      <span className={cn('flex h-full overflow-hidden rounded-lg border shadow-sm', option.value === 'dark' ? 'border-white/10 bg-[#181a20]' : 'bg-white', option.value === 'system' && 'bg-[linear-gradient(90deg,#fff_0_50%,#181a20_50%)]')}>
        <span className={cn('w-1/4 border-r p-1.5', option.value === 'dark' ? 'border-white/10 bg-[#22252d]' : 'bg-[#eef3fb]', option.value === 'system' && 'border-slate-200 bg-[#eef3fb]')}><span className="block size-3 rounded-sm bg-primary" /></span>
        <span className="flex-1 space-y-2 p-2.5"><span className="block h-2 w-3/4 rounded bg-current opacity-15" /><span className="block h-2 w-1/2 rounded bg-primary" /><span className="block h-2 w-4/5 rounded bg-current opacity-15" /></span>
      </span>
      {selected && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-3.5" strokeWidth={3} /></span>}
    </span>
    <span className="mt-2 flex items-center justify-center gap-1.5 text-sm font-medium"><Icon className="size-4 text-muted-foreground" aria-hidden />{option.label}</span>
  </Button>;
}
