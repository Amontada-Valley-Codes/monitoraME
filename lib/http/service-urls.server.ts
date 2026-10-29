import 'server-only';

function resolveServiceUrl(
  value: string | undefined,
  variableName: string,
  developmentFallback: string,
): string {
  const configured = value?.trim();
  if (!configured && process.env.NODE_ENV === 'production') {
    throw new Error(`${variableName} precisa estar configurada em produção.`);
  }

  const candidate = configured || developmentFallback;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error(`${variableName} precisa ser uma URL HTTP ou HTTPS válida.`);
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`${variableName} precisa ser uma URL HTTP ou HTTPS válida.`);
  }

  return url.toString().replace(/\/$/, '');
}

export function getBackendApiUrl(): string {
  return resolveServiceUrl(
    process.env.BACKEND_API_URL ?? process.env.NEXT_PUBLIC_API_URL,
    'BACKEND_API_URL',
    'http://localhost:3333',
  );
}

export function getPipelineApiUrl(): string {
  return resolveServiceUrl(
    process.env.PIPELINE_API_URL,
    'PIPELINE_API_URL',
    'http://127.0.0.1:8000',
  );
}
