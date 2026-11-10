'use client';

import { useEffect, useState } from 'react';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { BRAZILIAN_STATES } from '../domain/ibge';

type Municipality = { ibgeCode: string; name: string; uf: string };
const stateNames: Record<string, string> = { AC:'Acre',AL:'Alagoas',AP:'Amapá',AM:'Amazonas',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MT:'Mato Grosso',MS:'Mato Grosso do Sul',MG:'Minas Gerais',PA:'Pará',PB:'Paraíba',PR:'Paraná',PE:'Pernambuco',PI:'Piauí',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RS:'Rio Grande do Sul',RO:'Rondônia',RR:'Roraima',SC:'Santa Catarina',SP:'São Paulo',SE:'Sergipe',TO:'Tocantins' };

export function MunicipalityPicker({ uf, municipalityCode, onChange }: { uf: string; municipalityCode: string; onChange: (municipality: Municipality | null, uf: string) => void }) {
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [loadedUf, setLoadedUf] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!BRAZILIAN_STATES.includes(uf as typeof BRAZILIAN_STATES[number])) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/ibge/municipalities?uf=${uf}`, { signal: controller.signal, cache: 'force-cache' });
        const body = await response.json() as { items?: Municipality[]; message?: string };
        if (!response.ok) throw new Error(body.message ?? 'Não foi possível consultar municípios do IBGE.');
        setMunicipalities(body.items ?? []);
        setLoadedUf(uf);
        setError(null);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Não foi possível consultar municípios do IBGE.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [uf]);
  return <div className="grid gap-4 sm:grid-cols-2">
    <label className="block text-sm font-medium">UF
      <NativeSelect className="mt-1 w-full" value={uf} onChange={(event) => onChange(null, event.target.value)}>
        <NativeSelectOption value="">Selecione o estado</NativeSelectOption>
        {BRAZILIAN_STATES.map((state) => <NativeSelectOption key={state} value={state}>{state} — {stateNames[state]}</NativeSelectOption>)}
      </NativeSelect>
    </label>
    <label className="block text-sm font-medium">Município e código IBGE
      <NativeSelect className="mt-1 w-full" value={municipalityCode} disabled={!uf || loading || loadedUf !== uf || !municipalities.length} onChange={(event) => onChange(municipalities.find((item) => item.ibgeCode === event.target.value) ?? null, uf)}>
        <NativeSelectOption value="">{loading ? 'Carregando municípios...' : 'Selecione o município'}</NativeSelectOption>
        {loadedUf === uf && municipalities.map((item) => <NativeSelectOption key={item.ibgeCode} value={item.ibgeCode}>{item.name} · {item.ibgeCode}</NativeSelectOption>)}
      </NativeSelect>
      {error && <span role="alert" className="mt-1 block text-xs text-destructive">{error}</span>}
    </label>
  </div>;
}
