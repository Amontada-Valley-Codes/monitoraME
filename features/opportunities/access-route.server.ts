import axios from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookies, rotateSessionTokens, setSessionCookies, type SessionTokens } from '@/lib/http/session-tokens.server';
import { getBackendApiUrl } from '@/lib/http/service-urls.server';
import { isSessionRejected } from '@/shared/auth/refresh-failure';
import type { OpportunityAccessProfileDto } from './access-types';
import { toOpportunityAccessDto } from './access-policy';

const BACKEND_URL = getBackendApiUrl();
const PRIVATE_HEADERS = { 'cache-control': 'private, no-store' };

function errorResponse(status: number, code: string, message: string, requestId: string) {
  return NextResponse.json({ code, message }, {
    status,
    headers: { ...PRIVATE_HEADERS, 'X-Request-ID': requestId },
  });
}

function profileFrom(data: unknown): OpportunityAccessProfileDto | null {
  if (!data || typeof data !== 'object') return null;
  const profile = data as Record<string, unknown>;
  const currentUser = profile.currentUser as Record<string, unknown> | undefined;
  const subscription = profile.subscription as Record<string, unknown> | undefined;
  if (!currentUser || !subscription) return null;
  if (currentUser.role !== 'COMPANY_OWNER' && currentUser.role !== 'COMPANY_MEMBER') return null;
  if (currentUser.memberRole !== null && currentUser.memberRole !== 'COLABORADOR' && currentUser.memberRole !== 'GERENTE') return null;
  if (subscription.plan !== null && subscription.plan !== 'INDIVIDUAL' && subscription.plan !== 'TEAMS') return null;
  if (subscription.status !== null && typeof subscription.status !== 'string') return null;
  if (!Array.isArray(subscription.features) || !subscription.features.every((feature) => typeof feature === 'string')) return null;
  return {
    currentUser: { role: currentUser.role, memberRole: currentUser.memberRole },
    subscription: {
      plan: subscription.plan,
      status: subscription.status,
      features: subscription.features,
    },
  };
}

async function loadProfile(token: string, requestId: string) {
  const result = await axios.get<unknown>(`${BACKEND_URL}/companies/me/profile`, {
    timeout: 15_000,
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}`, 'X-Request-ID': requestId },
  });
  return result.data;
}

export async function getOpportunityAccessHandler(request: NextRequest) {
  const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  if (!accessToken && !refreshToken) return errorResponse(401, 'AUTH_REQUIRED', 'Entre para consultar o acesso da empresa.', requestId);

  let tokens: SessionTokens | null = null;
  let profileData: unknown;
  let accountRole: string | null = null;
  try {
    if (accessToken) {
      accountRole = accountRoleFrom(accessToken);
      profileData = await loadProfile(accessToken, requestId);
    } else if (refreshToken) {
      tokens = await rotateSessionTokens(refreshToken);
      accountRole = accountRoleFrom(tokens.accessToken);
      profileData = await loadProfile(tokens.accessToken, requestId);
    }
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401 && accessToken && !tokens && refreshToken) {
      try {
        tokens = await rotateSessionTokens(refreshToken);
        accountRole = accountRoleFrom(tokens.accessToken);
        profileData = await loadProfile(tokens.accessToken, requestId);
      } catch (retryError) {
        if (isSessionRejected(retryError)) {
          const response = errorResponse(401, 'AUTH_REQUIRED', 'Sua sessão expirou. Entre novamente.', requestId);
          clearSessionCookies(response.cookies);
          return response;
        }
        if (tokens) {
          const response = apiErrorResponse(retryError, requestId);
          setSessionCookies(response.cookies, tokens);
          return response;
        }
        return apiErrorResponse(retryError, requestId);
      }
    } else if (axios.isAxiosError(error) && error.response?.status === 401) {
      const response = errorResponse(401, 'AUTH_REQUIRED', 'Sua sessão expirou. Entre novamente.', requestId);
      clearSessionCookies(response.cookies);
      return response;
    } else {
      return apiErrorResponse(error, requestId);
    }
  }

  const profile = profileFrom(profileData);
  if (!profile) {
    const response = errorResponse(502, 'INVALID_ACCESS_PROFILE', 'A resposta de acesso da empresa está incompleta.', requestId);
    if (tokens) setSessionCookies(response.cookies, tokens);
    return response;
  }

  const developmentBypass = accountRole === 'ADMIN' && profile.currentUser.role === 'COMPANY_OWNER'
    && profile.subscription.plan === null && profile.subscription.status === null
    && !profile.subscription.features.includes('OPPORTUNITIES');
  const response = NextResponse.json(toOpportunityAccessDto(profile, developmentBypass), {
    headers: { ...PRIVATE_HEADERS, 'X-Request-ID': requestId },
  });
  if (tokens) setSessionCookies(response.cookies, tokens);
  return response;
}

function accountRoleFrom(token: string): string | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { role?: unknown };
    return typeof claims.role === 'string' ? claims.role : null;
  } catch {
    return null;
  }
}

function apiErrorResponse(error: unknown, requestId: string) {
  if (axios.isAxiosError(error) && error.response) {
    const status = error.response.status;
    const body = error.response.data as { message?: unknown; code?: unknown } | null;
    const message = typeof body?.message === 'string' ? body.message : 'Não foi possível consultar o acesso da empresa.';
    if (status === 403 || status === 404) {
      if (status === 403 && message === 'Company access is revoked') {
        return errorResponse(403, 'COMPANY_ACCESS_REVOKED', 'O acesso desta empresa foi revogado. Entre em contato com o suporte.', requestId);
      }
      const code = typeof body?.code === 'string' ? body.code : 'MEMBERSHIP_INACTIVE';
      return errorResponse(403, code, 'Sua conta não possui vínculo ativo com uma empresa.', requestId);
    }
    if (status === 409) return errorResponse(409, 'ACCESS_CONFLICT', message, requestId);
    return errorResponse(status, typeof body?.code === 'string' ? body.code : 'ACCESS_LOOKUP_FAILED', message, requestId);
  }
  return errorResponse(503, 'ACCESS_SERVICE_UNAVAILABLE', 'Não foi possível consultar o acesso agora. Tente novamente.', requestId);
}
