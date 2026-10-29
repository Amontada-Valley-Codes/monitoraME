import axios, { type Method } from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { getBackendApiUrl } from '../../../lib/http/service-urls.server';
import { canManageCompanies, parseAdminRole } from '../rules';
import { readRoleClaim } from './admin-access';

const BACKEND_URL = getBackendApiUrl();
const headers = { 'cache-control': 'private, no-store' };

export const adminProxyError = (status: number, message: string) => NextResponse.json({ message }, { status, headers });

/** Bloqueia no servidor quem não é administrador. O backend continua validando cada operação. */
export function requireAdmin(request: NextRequest): { token: string } | NextResponse {
  const token = request.cookies.get('access_token')?.value;
  if (!token) return adminProxyError(401, 'Sua sessão expirou. Entre novamente para continuar.');
  if (!canManageCompanies(parseAdminRole(readRoleClaim(token)))) return adminProxyError(403, 'Operação restrita a administradores.');
  return { token };
}

export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/** Erros do backend seguem { statusCode, error, message }; a interface recebe apenas a mensagem e o status. */
function translate(error: unknown) {
  if (!axios.isAxiosError(error) || !error.response) return adminProxyError(503, 'Serviço indisponível. Tente novamente em instantes.');
  const { status, data } = error.response as { status: number; data?: { message?: unknown } };
  const message = Array.isArray(data?.message) ? data.message.join(' ') : typeof data?.message === 'string' ? data.message : null;
  if (status === 401) return adminProxyError(401, 'Sua sessão expirou. Entre novamente para continuar.');
  if (status === 403) return adminProxyError(403, 'Operação restrita a administradores.');
  if (status === 404) return adminProxyError(404, message ?? 'Registro não encontrado. Atualize a lista.');
  if (status === 400 || status === 409 || status === 422) return adminProxyError(status, message ?? 'Operação recusada pela API.');
  return adminProxyError(502, 'A API não conseguiu concluir a operação.');
}

/** Repassa ao backend com o token da sessão, sem expô-lo ao navegador. */
export async function forwardAsAdmin(request: NextRequest, method: Method, path: string, options: { body?: unknown; params?: Record<string, string> } = {}) {
  const auth = requireAdmin(request);
  if (auth instanceof NextResponse) return auth;
  try {
    const response = await axios.request({
      method,
      url: `${BACKEND_URL}${path}`,
      data: options.body,
      params: options.params,
      timeout: 20_000,
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    return NextResponse.json(response.data ?? null, { status: response.status === 204 ? 200 : response.status, headers });
  } catch (error) {
    return translate(error);
  }
}
