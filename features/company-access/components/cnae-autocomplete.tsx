'use client';

import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';

type CnaeOption = { code: string; description: string; level: number; active: boolean };
const formatCnae = (value: string) => {
  const digits = value.replace(/\D/gu, '').slice(0, 7);
  if (digits.length <= 4) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 5)}/${digits.slice(5)}`;
};

export function CnaeAutocomplete({ value, onChange, onSelect, onValidityChange, invalid, id = 'cnae-search', formatCode = false, searchOnMount = false }: { value: string; onChange: (value: string) => void; onSelect?: (item: CnaeOption) => void; onValidityChange?: (code: string | null) => void; invalid?: boolean; id?: string; formatCode?: boolean; searchOnMount?: boolean }) {
  const [items, setItems] = useState<CnaeOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const validityCallback = useRef(onValidityChange);
  const [hasUserEdited, setHasUserEdited] = useState(searchOnMount);
  useEffect(() => { validityCallback.current = onValidityChange; }, [onValidityChange]);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2 || (!searchOnMount && !hasUserEdited)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/cnaes?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal, cache: 'no-store' });
        const body = await response.json() as { items?: CnaeOption[]; message?: string };
        if (!response.ok) throw new Error(body.message ?? 'Falha ao consultar o catálogo de CNAEs.');
        const activeItems = (body.items ?? []).filter((item) => item.active && item.code.length === 7);
        setItems(activeItems);
        const normalized = query.replace(/\D/gu, '');
        if (normalized.length === 7) validityCallback.current?.(activeItems.some((item) => item.code === normalized) ? normalized : null);
        setError(null);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Falha ao consultar CNAEs.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [value, hasUserEdited, searchOnMount]);

  return <div className="relative">
    <Input id={id} aria-label="Pesquisar CNAE por código ou descrição" value={formatCode ? formatCnae(value) : value} aria-invalid={invalid} placeholder="Digite código ou atividade" onChange={(event) => { setHasUserEdited(true); setError(null); onValidityChange?.(null); onChange(formatCode ? event.target.value.replace(/\D/gu, '').slice(0, 7) : event.target.value); }} />
    {loading && <p className="mt-1 text-xs text-muted-foreground">Consultando catálogo oficial...</p>}
    {error && <p role="alert" className="mt-1 text-xs text-destructive">{error}</p>}
    {!loading && items.length > 0 && <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md" role="listbox">
      {items.map((item) => <li key={item.code} role="option" aria-selected={value === item.code}>
        <button type="button" className="w-full rounded px-3 py-2 text-left text-sm hover:bg-accent" onClick={() => { onChange(formatCode ? item.code : item.code); onSelect?.(item); onValidityChange?.(item.code); setItems([]); }}>
          <span className="block font-mono text-xs">{formatCode ? formatCnae(item.code) : item.code}</span><span className="block text-xs text-muted-foreground">{item.description}</span>
        </button>
      </li>)}
    </ul>}
    <p className="mt-1 text-xs text-muted-foreground">Escolha um código ativo no catálogo do backend.</p>
  </div>;
}
