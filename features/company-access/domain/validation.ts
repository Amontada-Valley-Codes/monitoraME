import { CompanyDocument } from './entities';

export function validateRequiredDocuments(documents: CompanyDocument[]): boolean {
  const requiredDocs = documents.filter(doc => doc.required);
  return requiredDocs.every(doc => doc.status === 'ENVIADO' || doc.status === 'EM_ANALISE');
}

const FILE_SIGNATURES: Record<string, number[]> = {
  'application/pdf': [0x25, 0x50, 0x44, 0x46],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'image/jpeg': [0xff, 0xd8, 0xff],
};

/** Confere os primeiros bytes do arquivo: impede enviar outro conteúdo apenas renomeado. */
export async function validateFileSignature(file: File): Promise<{ valid: boolean; error?: string }> {
  const signature = FILE_SIGNATURES[file.type];
  if (!signature) return { valid: false, error: 'Formato inválido. Apenas PDF, PNG ou JPEG são permitidos.' };
  const header = new Uint8Array(await file.slice(0, signature.length).arrayBuffer());
  const matches = signature.every((byte, index) => header[index] === byte);
  return matches ? { valid: true } : { valid: false, error: 'O conteúdo do arquivo não corresponde ao formato informado.' };
}

export function validateFileConstraints(file: File): { valid: boolean; error?: string } {
  const MAX_SIZE_MB = 5;
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    return { valid: false, error: 'O arquivo excede o limite máximo de 5MB.' };
  }
  const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg'];
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Formato inválido. Apenas PDF, PNG ou JPEG são permitidos.' };
  }
  return { valid: true };
}
