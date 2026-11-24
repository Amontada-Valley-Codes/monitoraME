const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatEstimatedValue(value: string | number | null | undefined, nullLabel: 'Sigiloso' | 'Não informado' = 'Sigiloso') {
  if (value == null) return nullLabel;
  if (typeof value === 'string' && value.trim() === '') return 'Não informado';
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 'Não informado';
  return amount === 0 ? 'Sigiloso' : currencyFormatter.format(amount);
}
