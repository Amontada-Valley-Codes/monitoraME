'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { EditaisFiltros } from './types';

type Props = { onChange: (filters: EditaisFiltros) => void; onRefresh: () => void; isRefreshing: boolean };

export function EditaisFiltros({ onChange, onRefresh, isRefreshing }: Props) {
  const [busca, setBusca] = useState('');
  const [anoPublicacao, setAnoPublicacao] = useState('');
  const [anoCompra, setAnoCompra] = useState('');

  useEffect(() => {
    const timeout = window.setTimeout(() => onChange({
      busca: busca.trim().slice(0, 200),
      ano_publicacao: anoPublicacao ? Number(anoPublicacao) : undefined,
      ano_compra: anoCompra ? Number(anoCompra) : undefined,
    }), 400);
    return () => window.clearTimeout(timeout);
  }, [anoCompra, anoPublicacao, busca, onChange]);

  return (
    <section className="flex flex-col gap-3 border-b bg-card p-4 sm:flex-row sm:items-end sm:p-6" aria-label="Filtros de editais">
      <div className="min-w-0 flex-1">
        <label htmlFor="editais-busca" className="mb-1.5 block text-xs font-medium">Buscar editais</label>
        <div className="relative">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="editais-busca" value={busca} onChange={(event) => setBusca(event.target.value.slice(0, 200))} placeholder="Busque por objeto ou identificador" className="pl-9 pr-9 focus-visible:ring-2" maxLength={200} />
          {busca && <Button type="button" variant="ghost" size="icon-sm" className="absolute right-1 top-1/2 size-8 -translate-y-1/2" onClick={() => setBusca('')} aria-label="Limpar busca"><X /></Button>}
        </div>
      </div>
      <YearFilter id="ano-publicacao" label="Ano de publicação" value={anoPublicacao} onChange={setAnoPublicacao} />
      <YearFilter id="ano-compra" label="Ano da compra" value={anoCompra} onChange={setAnoCompra} />
      <Button type="button" variant="outline" onClick={onRefresh} disabled={isRefreshing} className="focus-visible:ring-2">
        <RefreshCw aria-hidden="true" className={isRefreshing ? 'animate-spin' : ''} /> Atualizar
      </Button>
    </section>
  );
}

function YearFilter({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return <div className="w-full sm:w-36">
    <label htmlFor={id} className="mb-1.5 block text-xs font-medium">{label}</label>
    <Input id={id} inputMode="numeric" type="number" min={2000} max={2100} placeholder="Todos" value={value} onChange={(event) => onChange(event.target.value)} />
  </div>;
}
