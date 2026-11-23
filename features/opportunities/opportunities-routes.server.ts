import axios from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookies, rotateSessionTokens, setSessionCookies, type SessionTokens } from '../../lib/http/session-tokens.server';
import { getBackendApiUrl } from '../../lib/http/service-urls.server';
import { isSessionRejected } from '../../shared/auth/refresh-failure';

const backendUrl = getBackendApiUrl();
const privateHeaders = { 'cache-control': 'private, no-store' };

function errorResponse(status: number, message: string, requestId: string) {
  return NextResponse.json({ message }, { status, headers: { ...privateHeaders, 'X-Request-ID': requestId } });
}

function backendPath(parts: string[]) {
  if (parts[0] === 'pncp' && parts.at(-1) === 'save' && (parts.length === 3 || parts.length === 4)) {
    const externalId = parts[1];
    const year = parts.length === 4 ? parts[2] : undefined;
    if (!externalId || (year !== undefined && !/^\d{4}$/.test(year))) return null;
    return `/companies/me/opportunities/pncp/${encodeURIComponent(externalId)}${year ? `/${year}` : ''}/save`;
  }
  if (parts[0] === 'opportunities' && parts[1] === 'saved' && parts.length === 2) return '/companies/me/opportunities/saved';
  if (parts[0] === 'matching-profile' && parts[1] === 'submit' && parts.length === 2) return '/companies/me/matching-profile/submit';
  if (parts[0] === 'matching-recommendations' && parts.length === 1) return '/companies/me/matching-recommendations';
  if (parts[0] === 'matches' && parts.length === 1) return '/companies/me/matches';
  if (parts[0] === 'matches' && parts.length === 2) return `/companies/me/matches/${encodeURIComponent(parts[1])}`;
  if (parts[0] === 'opportunities' && parts.length >= 3 && parts.at(-1) === 'save') {
    const procurementId = parts.slice(1, -1).join('/');
    if (procurementId) return `/companies/me/opportunities/${encodeURIComponent(procurementId)}/save`;
  }
  return null;
}

export async function opportunitiesRequest(request: NextRequest, parts: string[], method: 'GET' | 'POST' | 'DELETE') {
  const path = backendPath(parts);
  const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
  if (!path) return errorResponse(404, 'Rota de oportunidades não encontrada.', requestId);
  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  if (!accessToken && !refreshToken) return errorResponse(401, 'Sessão ausente ou expirada.', requestId);

  let tokens: SessionTokens | null = null;
  let refreshRejected = false;
  const refresh = async () => {
    try { return await rotateSessionTokens(refreshToken!); }
    catch (error) {
      refreshRejected = isSessionRejected(error);
      throw error;
    }
  };
  const execute = (token: string) => axios.request<unknown>({
    url: `${backendUrl}${path}${request.nextUrl.search}`,
    method,
    timeout: 25_000,
    ...(method === 'POST' ? { data: undefined } : {}),
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}`, 'X-Request-ID': requestId },
  });

  try {
    let result;
    if (accessToken) {
      try { result = await execute(accessToken); }
      catch (error) {
        if (!axios.isAxiosError(error) || error.response?.status !== 401 || !refreshToken) throw error;
        tokens = await refresh();
        result = await execute(tokens.accessToken);
      }
    } else {
      tokens = await refresh();
      result = await execute(tokens.accessToken);
    }
    const response = result.status === 204
      ? new NextResponse(null, { status: 204, headers: { ...privateHeaders, 'X-Request-ID': requestId } })
      : NextResponse.json(result.data, { status: result.status, headers: { ...privateHeaders, 'X-Request-ID': requestId } });
    if (tokens) setSessionCookies(response.cookies, tokens);
    return response;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const body = error.response.data as { message?: unknown } | undefined;
      const message = typeof body?.message === 'string' ? body.message : 'Não foi possível consultar oportunidades.';
      const upstream = error.response.data;
      const details = upstream && typeof upstream === 'object' && !Array.isArray(upstream)
        ? upstream as Record<string, unknown> : {};
      const response = NextResponse.json({ ...details, message }, { status: error.response.status, headers: { ...privateHeaders, 'X-Request-ID': requestId } });
      if (tokens) setSessionCookies(response.cookies, tokens);
      else if (refreshRejected) clearSessionCookies(response.cookies);
      return response;
    }
    if (refreshRejected) {
      const response = errorResponse(401, 'Sessão expirada. Entre novamente.', requestId);
      clearSessionCookies(response.cookies);
      return response;
    }
    return errorResponse(503, 'Serviço de oportunidades temporariamente indisponível.', requestId);
  }
}
