import axios from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { companyRegistrationSchema, documentFieldByPath, type AccessRequestPath } from '../domain/company-registration';
import { validateFileConstraints, validateFileSignature } from '../domain/validation';
import { BACKEND_URL, accessTokenFrom, backendError, jsonError, privateHeaders, refreshSessionCookies } from './backend.server';

/** POST /companies — cria e vincula a empresa à conta autenticada. Não depende de aprovação administrativa. */
export async function createCompanyHandler(request: NextRequest) {
  const token = accessTokenFrom(request);
  if (!token) return jsonError(401, 'Sua sessão expirou. Entre novamente para continuar.');

  const multipart = request.headers.get('content-type')?.includes('multipart/form-data') ?? false;
  const form = multipart ? await request.formData().catch(() => null) : null;
  const file = form?.get('file');
  if (multipart && !(file instanceof File)) return jsonError(422, 'Anexe o cartão CNPJ antes de cadastrar.');
  if (file instanceof File) {
    const constraints = validateFileConstraints(file);
    const signature = constraints.valid ? await validateFileSignature(file) : constraints;
    if (!signature.valid) return jsonError(422, signature.error ?? 'Cartão CNPJ inválido.');
  }
  const raw = multipart ? (() => { try { return JSON.parse(String(form?.get('company') ?? 'null')); } catch { return null; } })() : await request.json().catch(() => null);
  const parsed = companyRegistrationSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonError(422, 'Revise os dados da empresa.', { fields: parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })) });
  }

  const idempotencyKey = request.headers.get('idempotency-key');
  try {
    const { data, status } = await axios.post<{ id: string; status: string }>(`${BACKEND_URL}/companies`, parsed.data, {
      timeout: 20_000,
      headers: { Authorization: `Bearer ${token}`, ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}) },
    });
    const response = NextResponse.json({ company: data }, { status, headers: privateHeaders });
    await refreshSessionCookies(request, response);
    if (file instanceof File) {
      const upload = new FormData();
      const size = ({ MEI: 'mei', ME: 'me', EPP: 'eep', DEMAIS: 'gov' } as const)[parsed.data.companySize];
      upload.append(documentFieldByPath[size], file, file.name);
      try {
        await axios.post(`${BACKEND_URL}/companies/me/access-requests/${size}`, upload, {
          timeout: 30_000,
          headers: { Authorization: `Bearer ${response.cookies.get('access_token')?.value ?? token}` },
        });
      } catch (uploadError) {
        if (!axios.isAxiosError(uploadError) || uploadError.response?.status !== 409) {
          const partial = NextResponse.json({ company: { ...data, documentUploaded: false, documentError: 'Empresa criada, mas o cartão CNPJ não foi enviado. Tente novamente.' } }, { status, headers: privateHeaders });
          response.cookies.getAll().forEach((cookie) => partial.cookies.set(cookie));
          return partial;
        }
      }
      const complete = NextResponse.json({ company: { ...data, documentUploaded: true } }, { status, headers: privateHeaders });
      response.cookies.getAll().forEach((cookie) => complete.cookies.set(cookie));
      return complete;
    }
    return response;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 409) {
      const raw = error.response.data as { message?: unknown } | undefined;
      const message = typeof raw?.message === 'string' && !/constraint|duplicate|key|prisma/i.test(raw.message)
        ? raw.message
        : 'Este CNPJ já está cadastrado ou sua conta já está vinculada a uma empresa.';
      return jsonError(409, message);
    }
    return backendError(error, 'Não foi possível cadastrar a empresa.');
  }
}

const isPath = (value: string): value is AccessRequestPath => value in documentFieldByPath;

/** Recebe o cartão CNPJ, valida no servidor e repassa ao backend com a sessão da conta. Nada é armazenado aqui. */
export async function submitCnpjCardHandler(request: NextRequest, size: string) {
  const token = accessTokenFrom(request);
  if (!token) return jsonError(401, 'Sua sessão expirou. Entre novamente para continuar.');
  if (!isPath(size)) return jsonError(400, 'Porte da empresa inválido.');

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return jsonError(400, 'Anexe o cartão CNPJ.');

  const constraints = validateFileConstraints(file);
  const signature = constraints.valid ? await validateFileSignature(file) : constraints;
  if (!signature.valid) return jsonError(422, signature.error ?? 'Arquivo inválido.');

  const body = new FormData();
  body.append(documentFieldByPath[size], file, file.name);
  try {
    const { data, status } = await axios.post(`${BACKEND_URL}/companies/me/access-requests/${size}`, body, {
      timeout: 30_000,
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(data, { status, headers: privateHeaders });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 409) {
      return jsonError(409, 'O cartão CNPJ desta empresa já foi enviado e está registrado para a conferência.');
    }
    return backendError(error, 'Não foi possível enviar o cartão CNPJ.');
  }
}
