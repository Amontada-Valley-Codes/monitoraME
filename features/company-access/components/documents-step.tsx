'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FileUp, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { maskCnpj } from '../domain/cnpj';
import { accessRequestPath } from '../domain/company-registration';
import { validateFileConstraints, validateFileSignature } from '../domain/validation';
import type { CreatedRegistration } from '../hooks/use-company-access';
import { CompanyAccessApiError, companyAccessApiRepository } from '../infrastructure/company-access-api';

const PLANS_PATH = '/assinatura/pagamento?perfil=empresa';

interface DocumentsStepProps {
  created: CreatedRegistration | null;
  onFinish: () => void;
  nextPath?: string;
  initialFile?: File | null;
}

export function DocumentsStep({ created, onFinish, nextPath = PLANS_PATH, initialFile = null }: DocumentsStepProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [file, setFile] = useState<File | null>(initialFile);
  const sending = useRef(false);

  const goToPlans = () => {
    onFinish();
    router.push(nextPath);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (!selected) return;
    const constraints = validateFileConstraints(selected);
    const signature = constraints.valid ? await validateFileSignature(selected) : constraints;
    if (!signature.valid) {
      setError(signature.error || 'Arquivo inválido.');
      return;
    }
    setError(null);
    setFile(selected);
  };

  const handleSubmit = async () => {
    if (!created) {
      setError('Cadastre a empresa antes de enviar o cartão CNPJ.');
      return;
    }
    if (!file) {
      setError('Anexe o cartão CNPJ ou escolha enviar depois.');
      return;
    }
    if (sending.current) return;
    sending.current = true;
    setSubmitting(true);
    try {
      await companyAccessApiRepository.submitAccessRequest(accessRequestPath(created.companySize), file);
      goToPlans();
    } catch (err) {
      if (err instanceof CompanyAccessApiError && err.status === 409) {
        goToPlans();
        return;
      }
      setError(`${err instanceof Error ? err.message : 'Erro inesperado ao enviar.'} A empresa já está cadastrada; tente novamente ou envie depois.`);
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Envio do Cartão CNPJ</h2>
        <p className="text-sm text-muted-foreground">
          {created ? <>Empresa cadastrada: CNPJ <b>{maskCnpj(created.cnpj)}</b>. </> : null}
          Anexe o cartão CNPJ (PDF, PNG ou JPEG, até 5 MB).
        </p>
      </div>

      <p className="p-3 bg-muted/50 text-sm rounded border">
        O envio não depende de aprovação prévia: o acesso é liberado assim que o pagamento for confirmado.
        A equipe MonitoraME confere o documento depois e pode revogar o acesso em caso de divergência.
      </p>

      {error && <div role="alert" className="p-3 bg-destructive/10 text-destructive text-sm rounded border border-destructive/20">{error}</div>}

      <div className="border p-4 rounded-md flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-medium text-sm flex items-center gap-2">
            Cartão CNPJ
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Necessário para a conferência</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">{file ? `${file.name} · ${Math.round(file.size / 1024)} KB` : 'Nenhum arquivo selecionado'}</p>
        </div>
        <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 border rounded-md text-xs font-medium hover:bg-muted">
          <FileUp className="size-4" />
          {file ? 'Substituir' : 'Selecionar arquivo'}
          <input type="file" className="sr-only" onChange={handleFileChange} accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" />
        </label>
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-4">
        <Button type="button" variant="ghost" disabled={submitting || !created} onClick={goToPlans}>
          Enviar depois
        </Button>
        <Button type="button" onClick={handleSubmit} disabled={!file || submitting || !created}>
          {submitting && <Loader2 className="animate-spin" />}
          {submitting ? 'Enviando...' : nextPath === PLANS_PATH ? 'Enviar e seguir para o pagamento' : 'Enviar e continuar'}
        </Button>
      </div>
      <p className="text-right text-xs text-muted-foreground">Ao enviar depois, o cartão continua necessário para a conferência administrativa.</p>
    </div>
  );
}
