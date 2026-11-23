import axios from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookies, rotateSessionTokens, setSessionCookies, type SessionTokens } from '../../../lib/http/session-tokens.server';
import { getBackendApiUrl } from '../../../lib/http/service-urls.server';
import { isSessionRejected } from '../../../shared/auth/refresh-failure';

const backendUrl = getBackendApiUrl();
const paths = {
  profile: '/companies/me/profile',
  'matching-profile': '/companies/me/matching-profile',
  'matching-offerings': '/companies/me/matching-offerings',
  'matching-preferences': '/companies/me/matching-preferences',
} as const;
type Resource = keyof typeof paths;

function errorResponse(status: number, message: string, requestId: string) {
  return NextResponse.json({ message }, { status, headers: { 'cache-control': 'private, no-store', 'X-Request-ID': requestId } });
}

export async function companyProfileRequest(request: NextRequest, resource: string, method: 'GET' | 'PATCH') {
  if (!(resource in paths)) return errorResponse(404, 'Recurso de perfil não encontrado.', crypto.randomUUID());
  const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  if (!accessToken && !refreshToken) return errorResponse(401, 'Sessão ausente ou expirada.', requestId);
  const body = method === 'PATCH' ? await request.json().catch(() => null) : undefined;
  if (method === 'PATCH' && (!body || typeof body !== 'object' || Array.isArray(body))) return errorResponse(400, 'Envie um objeto JSON válido.', requestId);

  let tokens: SessionTokens | null = null;
  const execute = (token: string) => axios.request<unknown>({
    url: `${backendUrl}${paths[resource as Resource]}`,
    method,
    timeout: 20_000,
    data: body,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Request-ID': requestId,
      ...(method === 'PATCH' ? { 'Content-Type': 'application/json' } : {}),
    },
    // Axios requires transformRequest to return a transportable body. Passing
    // through this parsed object raises ERR_BAD_REQUEST before any HTTP call.
    transformRequest: method === 'PATCH' ? [(data) => JSON.stringify(data)] : undefined,
  });

  try {
    let result;
    if (accessToken) {
      try {
        result = await execute(accessToken);
      } catch (error) {
        if (!axios.isAxiosError(error) || error.response?.status !== 401 || !refreshToken) throw error;
        tokens = await rotateSessionTokens(refreshToken);
        result = await execute(tokens.accessToken);
      }
    } else {
      tokens = await rotateSessionTokens(refreshToken!);
      result = await execute(tokens.accessToken);
    }
    const response = NextResponse.json(result.data, { status: result.status, headers: { 'cache-control': 'private, no-store', 'X-Request-ID': requestId } });
    if (tokens) setSessionCookies(response.cookies, tokens);
    return response;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const data = error.response.data as { message?: unknown } | undefined;
      const message = typeof data?.message === 'string' ? data.message : 'Não foi possível consultar os dados da empresa.';
      const details = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
      const response = NextResponse.json({ ...details, message }, { status: error.response.status, headers: { 'cache-control': 'private, no-store', 'X-Request-ID': requestId } });
      if (tokens) setSessionCookies(response.cookies, tokens);
      else if (isSessionRejected(error)) clearSessionCookies(response.cookies);
      return response;
    }
    if (axios.isAxiosError(error) && error.code === 'ECONNABORTED') {
      return errorResponse(504, 'O Backend demorou para responder. Tente novamente.', requestId);
    }
    if (axios.isAxiosError(error) && error.request) {
      return errorResponse(503, 'Não foi possível conectar ao Backend. Tente novamente.', requestId);
    }
    if (isSessionRejected(error)) {
      const response = errorResponse(401, 'Sessão expirada. Entre novamente.', requestId);
      clearSessionCookies(response.cookies);
      return response;
    }
    return errorResponse(503, 'Serviço temporariamente indisponível. Tente novamente.', requestId);
  }
}
