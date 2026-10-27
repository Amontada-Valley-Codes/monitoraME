'use client';

import { useState, type SyntheticEvent } from 'react';
import { Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isValidCnpj, maskCnpj, normalizeCnpj } from '../domain/cnpj';
import type { CnpjLookupResult } from '../domain/company-registration';
import { CompanyAccessApiError, companyAccessApiRepository } from '../infrastructure/company-access-api';

interface IdentificationStepProps {
  initialCnpj: string;
  onContinue: (cnpj: string, lookup: CnpjLookupResult | null) => void;
}

export function IdentificationStep({ initialCnpj, onContinue }: IdentificationStepProps) {
  const [cnpj, setCnpj] = useState(maskCnpj(initialCnpj));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lookupFailed, setLookupFailed] = useState(false);
  const valid = isValidCnpj(cnpj);

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!valid) {
      setError('CNPJ inválido. Confira os dígitos verificadores.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      onContinue(normalizeCnpj(cnpj), await companyAccessApiRepository.lookupCnpj(normalizeCnpj(cnpj)));
    } catch (err) {
      setLookupFailed(true);
      setError(err instanceof CompanyAccessApiError ? err.message : 'Consulta automática indisponível. Preencha os dados manualmente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <h2 className="text-xl font-bold tracking-tight">Identificação da Empresa</h2>
      <p className="text-sm text-muted-foreground">
        Informe o CNPJ. Buscamos os dados públicos na OpenCNPJ para preencher o cadastro, e você revisa tudo na próxima etapa.
      </p>

      {error && <div role="alert" className="p-3 bg-warning-soft text-warning text-sm rounded border border-warning/30">{error}</div>}

      <div>
        <label htmlFor="cnpj" className="block text-sm font-medium mb-1">CNPJ</label>
        <Input
          id="cnpj"
          value={cnpj}
          onChange={(e) => {
            setCnpj(maskCnpj(e.target.value));
            setLookupFailed(false);
          }}
          placeholder="00.000.000/0001-00"
          inputMode="text"
          autoComplete="off"
          aria-invalid={cnpj.length >= 18 && !valid}
          required
        />
        <p className="mt-1 text-xs text-muted-foreground">Aceita CNPJ numérico e alfanumérico.</p>
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-4">
        {lookupFailed && valid && (
          <Button type="button" variant="outline" onClick={() => onContinue(normalizeCnpj(cnpj), null)}>
            Preencher manualmente
          </Button>
        )}
        <Button type="submit" disabled={loading || !valid}>
          {loading ? <Loader2 className="animate-spin" /> : <Search />}
          {loading ? 'Consultando...' : 'Consultar e continuar'}
        </Button>
      </div>
    </form>
  );
}
