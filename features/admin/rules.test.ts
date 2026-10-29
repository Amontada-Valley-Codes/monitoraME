import { describe, expect, it } from 'vitest';
import { adminDemoFixture } from './demo-fixture';
import { buildAdminOverview, canManageCompanies, formatCnpj, parseAdminRole } from './rules';
import type { AdminCompany } from './types';

const companies = adminDemoFixture.companies as readonly AdminCompany[] as AdminCompany[];

describe('admin rules', () => {
  it('recognizes only admin and monitor profiles', () => {
    expect(parseAdminRole('ADMIN')).toBe('admin');
    expect(parseAdminRole(' monitor ')).toBe('monitor');
    expect(parseAdminRole('PERSON')).toBeNull();
    expect(parseAdminRole(null)).toBeNull();
  });

  it('lets only admins manage companies', () => {
    expect(canManageCompanies('admin')).toBe(true);
    expect(canManageCompanies('monitor')).toBe(false);
    expect(canManageCompanies(null)).toBe(false);
  });

  it('formats CNPJ digits', () => {
    expect(formatCnpj('00000000000191')).toBe('00.000.000/0001-91');
    expect(formatCnpj('123')).toBe('123');
  });

  it('summarizes companies by access status, size and municipality', () => {
    const overview = buildAdminOverview(companies, [...adminDemoFixture.activity], adminDemoFixture.generated_at);
    expect(overview.companies_by_status).toEqual({ pending: 4, active: 11, suspended: 2, rejected: 2 });
    expect(Object.values(overview.companies_by_size).reduce((total, value) => total + value, 0)).toBe(11);
    expect(overview.top_municipalities[0]).toMatchObject({ municipality: { name: 'Fortaleza', ibge_code: '2304400' }, total: 3 });
  });

  it('lists pending requests oldest first and keeps the existing demo protocol', () => {
    const overview = buildAdminOverview(companies, [], adminDemoFixture.generated_at);
    expect(overview.pending_requests.map((item) => item.protocol)).toEqual(['REQ-2026-91C2D', 'REQ-2026-88A9F', 'REQ-2026-93F10', 'REQ-2026-94A7B']);
  });

  it('builds an empty overview without data', () => {
    const overview = buildAdminOverview([], [], adminDemoFixture.generated_at);
    expect(overview.companies_by_status).toEqual({ pending: 0, active: 0, suspended: 0, rejected: 0 });
    expect(overview.pending_requests).toEqual([]);
  });
});
