'use client';

import React from 'react';
import { TrackingStatusView } from '@/features/company-access/components/tracking-status-view';

// Dados de exemplo para visualização imediata (mock inicial)
const mockRequest = {
  cnpj: '12.345.678/0001-99',
  legalName: 'Comércio e Serviços LTDA',
  tradeName: 'Exemplo Corp',
  status: 'LIBERADO' as const,
  paymentStatus: 'CONFIRMADO' as const,
  verificationStatus: 'AGUARDANDO_REVISAO' as const,
  protocol: 'PROT-2026-9841',
  estimatedAnalysisDays: 3,
  documents: [
    { id: 'doc-cartao-cnpj', name: 'Cartão CNPJ', required: true, status: 'ENVIADO' as const, fileUrl: 'cartao_cnpj.pdf' }
  ]
};

export default function TrackingPage() {
  const handleReplaceDocument = (docId: string, file: File) => {
    console.log(`Substituir documento ${docId} pelo arquivo ${file.name}`);
    // Implementar chamada ao serviço/API de upload
  };

  return (
    <main className="min-h-screen bg-background py-10">
      <TrackingStatusView request={mockRequest} onReplaceDocument={handleReplaceDocument} />
    </main>
  );
}
