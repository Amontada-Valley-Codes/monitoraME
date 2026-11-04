export function isPublicOpportunitiesPath(pathname: string): boolean {
  return pathname === '/oportunidades'
    || pathname === '/oportunidades/'
    || pathname === '/oportunidades/perfil'
    || pathname === '/oportunidades/perfil/';
}
