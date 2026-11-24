import { describe, expect, it } from 'vitest';
import { formatEstimatedValue } from './format-estimated-value';

describe('formatEstimatedValue', () => {
  it('mostra sigiloso para valor nulo ou zero', () => {
    expect(formatEstimatedValue(null)).toBe('Sigiloso');
    expect(formatEstimatedValue(0)).toBe('Sigiloso');
    expect(formatEstimatedValue('0')).toBe('Sigiloso');
  });

  it('distingue valor nulo na listagem de editais', () => {
    expect(formatEstimatedValue(null, 'Não informado')).toBe('Não informado');
    expect(formatEstimatedValue(undefined, 'Não informado')).toBe('Não informado');
    expect(formatEstimatedValue(0, 'Não informado')).toBe('Sigiloso');
  });

  it('mantém valores publicados e distingue texto inválido', () => {
    expect(formatEstimatedValue(1250)).toBe('R$ 1.250,00');
    expect(formatEstimatedValue('indisponível')).toBe('Não informado');
  });
});
