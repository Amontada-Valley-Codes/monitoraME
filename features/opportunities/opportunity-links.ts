export function opportunityDetailsHref(noticeId: string): string {
  const segments = noticeId.split('/').filter(Boolean).map(encodeURIComponent);
  return `/oportunidades/edital/${segments.join('/')}`;
}
