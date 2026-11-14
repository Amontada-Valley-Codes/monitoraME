'use client';

import { useEffect, useState } from 'react';
import { Mic, RefreshCw, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { EditaisFiltros } from './types';
import { useSpeechTranscription } from '../opportunities/use-speech-transcription';

type Props = { onChange: (filters: EditaisFiltros) => void; onRefresh: () => void; isRefreshing: boolean };

export function EditaisFiltros({ onChange, onRefresh, isRefreshing }: Props) {
  const [busca, setBusca] = useState('');
  const [anoPublicacao, setAnoPublicacao] = useState('');
  const [anoCompra, setAnoCompra] = useState('');
  const { supported, listening, error, start, stop, clearError } = useSpeechTranscription((transcript) => setBusca(transcript.slice(0, 200)));

  useEffect(() => {
    const timeout = window.setTimeout(() => onChange({
      busca: busca.trim().slice(0, 200),
      ano_publicacao: anoPublicacao ? Number(anoPublicacao) : undefined,
      ano_compra: anoCompra ? Number(anoCompra) : undefined,
    }), 400);
    return () => window.clearTimeout(timeout);
  }, [anoCompra, anoPublicacao, busca, onChange]);

  const handleMic = () => {
    clearError();
    if (listening) stop();
    else start();
  };

  return (
    <section className="flex flex-col gap-3 border-b bg-card p-4 sm:flex-row sm:items-end sm:p-6" aria-label="Filtros de editais">
      <div className="min-w-0 flex-1">
        <label htmlFor="editais-busca" className="mb-1.5 block text-xs font-medium">Buscar editais</label>
        <div className="relative">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--icon-accent)]" />
          <Input id="editais-busca" value={busca} onChange={(event) => setBusca(event.target.value.slice(0, 200))} placeholder="Busque por objeto ou identificador" className="pl-9 pr-20 focus-visible:ring-2" maxLength={200} />
          <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center">
            {busca && <Button type="button" variant="ghost" size="icon-sm" className="size-8" onClick={() => setBusca('')} aria-label="Limpar busca"><X className="text-[var(--icon-accent)]" /></Button>}
            <Button type="button" variant={listening ? 'secondary' : 'ghost'} size="icon-sm" className="size-8" onClick={handleMic} disabled={supported === false} aria-label={listening ? 'Parar busca por voz' : 'Buscar por voz'} aria-pressed={listening} title={supported === false ? 'Busca por voz indisponível neste navegador' : undefined}><Mic className={`text-[var(--icon-accent)] ${listening ? 'animate-pulse' : ''}`} /></Button>
          </div>
          {error && <p role="status" className="absolute right-0 top-full z-30 mt-1 rounded-md border border-destructive/20 bg-background px-2 py-1.5 text-xs text-destructive shadow-sm">{error}</p>}
          {listening && <p role="status" aria-live="polite" className="absolute right-0 top-full z-30 mt-1 rounded-md border bg-background px-2 py-1.5 text-xs text-brand shadow-sm">Ouvindo…</p>}
        </div>
      </div>
      <YearFilter id="ano-publicacao" label="Ano de publicação" value={anoPublicacao} onChange={setAnoPublicacao} />
      <YearFilter id="ano-compra" label="Ano da compra" value={anoCompra} onChange={setAnoCompra} />
      <Button type="button" variant="outline" onClick={onRefresh} disabled={isRefreshing} className="focus-visible:ring-2">
        <RefreshCw aria-hidden="true" className={`text-[var(--icon-accent)] ${isRefreshing ? 'animate-spin' : ''}`} /> Atualizar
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
