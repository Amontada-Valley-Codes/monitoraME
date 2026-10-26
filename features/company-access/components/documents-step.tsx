'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CompanyDocument, CompanySize } from '../domain/entities';
import { validateFileConstraints, validateFileSignature, validateRequiredDocuments } from '../domain/validation';
import { companyAccessApiRepository } from '../infrastructure/company-access-api';

interface DocumentsStepProps {
  companySize?: CompanySize;
  documents: CompanyDocument[];
  onUpdateDocuments: (docs: CompanyDocument[]) => void;
  onPrev: () => void;
}

export function DocumentsStep({ companySize, documents, onUpdateDocuments, onPrev }: DocumentsStepProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = async (docId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateFileConstraints(file);
    const signature = validation.valid ? await validateFileSignature(file) : validation;
    if (!signature.valid) {
      setError(signature.error || 'Arquivo inválido.');
      return;
    }

    setError(null);
    setSelectedFile(file);
    const updated = documents.map(doc => 
      doc.id === docId ? { ...doc, status: 'ENVIADO' as const, fileUrl: file.name } : doc
    );
    onUpdateDocuments(updated);
  };

  const isComplete = validateRequiredDocuments(documents);

  const handleFinalSubmit = async () => {
    if (!isComplete) {
      setError('Existem documentos obrigatórios pendentes de envio.');
      return;
    }

    if (!selectedFile) {
      setError('Por favor, anexe o cartão CNPJ.');
      return;
    }

    if (!companySize) {
      setError('Informe o porte da empresa na etapa de identificação.');
      return;
    }

    setSubmitting(true);
    try {
      await companyAccessApiRepository.submitAccessRequest(companySize, selectedFile);
      router.push('/access-requests/protocolo-gerado');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro inesperado ao submeter.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Envio do Cartão CNPJ</h2>
        <p className="text-sm text-muted-foreground">Anexe o cartão CNPJ da empresa (PDF, PNG ou JPEG, até 5 MB).</p>
      </div>

      <p className="p-3 bg-muted/50 text-sm rounded border">
        O envio não depende de aprovação prévia: o acesso é liberado assim que o pagamento for confirmado.
        A equipe MonitoraME confere o documento depois e pode revogar o acesso em caso de divergência.
      </p>

      {error && <div className="p-3 bg-destructive/10 text-destructive text-sm rounded border border-destructive/20">{error}</div>}

      <div className="space-y-4">
        {documents.map((doc) => (
          <div key={doc.id} className="border p-4 rounded-md flex items-center justify-between">
            <div>
              <div className="font-medium text-sm flex items-center gap-2">
                {doc.name}
                {doc.required ? (
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Obrigatório</span>
                ) : (
                  <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded">Opcional</span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Status: <span className="font-semibold">{doc.status}</span> {doc.fileUrl && `(${doc.fileUrl})`}</p>
            </div>
            <div>
              <label className="cursor-pointer inline-flex items-center px-3 py-1.5 border rounded-md text-xs font-medium hover:bg-muted">
                {doc.status === 'ENVIADO' ? 'Substituir' : 'Enviar Arquivo'}
                <input type="file" className="hidden" onChange={(e) => handleFileChange(doc.id, e)} accept=".pdf,.png,.jpg,.jpeg" />
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between pt-4">
        <button type="button" onClick={onPrev} className="px-4 py-2 border rounded-md text-sm font-medium">
          Voltar
        </button>
        <button 
          type="button" 
          onClick={handleFinalSubmit} 
          disabled={!isComplete || submitting}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium disabled:opacity-50"
        >
          {submitting ? 'A enviar...' : 'Enviar e seguir para o pagamento'}
        </button>
      </div>
    </div>
  );
}
