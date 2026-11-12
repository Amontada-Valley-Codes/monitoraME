export function isPublicOpportunitiesPath(pathname: string): boolean {
  return pathname === '/oportunidades'
    || pathname === '/oportunidades/'
    || /^\/oportunidades\/edital\/[^/]+(?:\/.*)?$/.test(pathname);
}
