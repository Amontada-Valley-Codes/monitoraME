'use client';

import React from 'react';
import { CnpjVerificationStatus, CompanyAccessRequest, PaymentStatus } from '../domain/entities';

interface TrackingStatusViewProps {
  request: CompanyAccessRequest;
  onReplaceDocument: (docId: string, file: File) => void;
}

const PAYMENT: Record<PaymentStatus, { label: string; description: string; className: string }> = {
  PENDENTE: { label: 'Aguardando pagamento', description: 'Conclua o pagamento para liberar o acesso ao plano escolhido.', className: 'bg-amber-100 text-amber-800' },
  CONFIRMADO: { label: 'Pagamento confirmado', description: 'O acesso aos módulos do seu plano já está liberado.', className: 'bg-green-100 text-green-800' },
  RECUSADO: { label: 'Pagamento recusado', description: 'Revise a forma de pagamento para liberar o acesso.', className: 'bg-red-100 text-red-800' },
};

const VERIFICATION: Record<CnpjVerificationStatus, { label: string; description: string; className: string }> = {
  AGUARDANDO_REVISAO: { label: 'Aguardando revisão', description: 'A equipe MonitoraME vai conferir o cartão CNPJ. Isso não bloqueia o seu acesso.', className: 'bg-amber-100 text-amber-800' },
  VALIDADO: { label: 'Validado', description: 'O cartão CNPJ confere com os dados cadastrados.', className: 'bg-green-100 text-green-800' },
  DIVERGENTE: { label: 'Divergência encontrada', description: 'Envie um cartão CNPJ atualizado para evitar a revogação do acesso.', className: 'bg-red-100 text-red-800' },
  ACESSO_REVOGADO: { label: 'Acesso revogado', description: 'O acesso foi revogado após a verificação do cartão CNPJ.', className: 'bg-red-100 text-red-800' },
};

export function TrackingStatusView({ request, onReplaceDocument }: TrackingStatusViewProps) {
  const payment = PAYMENT[request.paymentStatus ?? 'PENDENTE'];
  const verificationStatus = request.verificationStatus ?? 'AGUARDANDO_REVISAO';
  const verification = VERIFICATION[verificationStatus];
  const canReplace = verificationStatus === 'AGUARDANDO_REVISAO' || verificationStatus === 'DIVERGENTE';

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
      <div className="bg-card border rounded-lg p-6 shadow-sm space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Acompanhamento do Cadastro</h1>
          <p className="text-sm text-muted-foreground mt-1">Protocolo: <span className="font-mono font-semibold">{request.protocol}</span></p>
        </div>

        <div className="border-t pt-4 grid grid-cols-2 gap-4 text-sm">
          <div><strong>Empresa:</strong> {request.legalName}</div>
          <div><strong>CNPJ:</strong> {request.cnpj}</div>
        </div>

        <div className="border-t pt-4 grid gap-4 sm:grid-cols-2">
          <section aria-labelledby="payment-title" className="rounded-md border p-4 space-y-2">
            <h2 id="payment-title" className="text-sm font-semibold">Pagamento e acesso</h2>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${payment.className}`}>{payment.label}</span>
            <p className="text-xs text-muted-foreground">{payment.description}</p>
          </section>

          <section aria-labelledby="verification-title" className="rounded-md border p-4 space-y-2">
            <h2 id="verification-title" className="text-sm font-semibold">Verificação do cartão CNPJ</h2>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${verification.className}`}>{verification.label}</span>
            <p className="text-xs text-muted-foreground">{verification.description}</p>
            {request.verificationNote && <p className="text-xs text-destructive">Motivo: {request.verificationNote}</p>}
          </section>
        </div>

        {canReplace && (
          <div className="border-t pt-4 space-y-3">
            <h3 className="font-semibold text-sm">Documento enviado</h3>
            <p className="text-xs text-muted-foreground">Você pode substituir o cartão CNPJ enquanto a verificação não for concluída.</p>

            <div className="space-y-2">
              {request.documents.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between bg-muted/30 p-3 rounded text-sm">
                  <div>
                    <span className="font-medium">{doc.name}</span>
                    <span className="ml-2 text-xs text-muted-foreground">({doc.status})</span>
                    {doc.rejectionReason && <p className="text-xs text-destructive mt-1">Motivo: {doc.rejectionReason}</p>}
                  </div>
                  <label className="cursor-pointer text-xs underline font-medium text-primary">
                    Substituir
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onReplaceDocument(doc.id, file);
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
