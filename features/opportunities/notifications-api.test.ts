import { describe, expect, it } from 'vitest';
import { notificationDestination, type InternalNotification } from './notifications-api';

const item: InternalNotification = { id: '1', accountId: 'a', companyId: 'c', type: 'MATCH_FOUND', title: 'Novas oportunidades', message: 'Três novas', data: { url: '/oportunidades/compativeis' }, dedupeKey: null, readAt: null, createdAt: '2026-11-22T12:00:00.000Z' };

describe('notification destination', () => {
  it('uses the contracted matching path', () => expect(notificationDestination(item)).toBe('/oportunidades/compativeis'));
  it('does not navigate for an announcement', () => expect(notificationDestination({ ...item, type: 'SYSTEM_ANNOUNCEMENT' })).toBeNull());
  it('rejects external and protocol-relative URLs', () => {
    expect(notificationDestination({ ...item, data: { url: 'https://example.com' } })).toBeNull();
    expect(notificationDestination({ ...item, data: { url: '//example.com' } })).toBeNull();
  });
});
