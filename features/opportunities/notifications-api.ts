import { apiRequest } from '../../lib/http/api-client';

export type InternalNotification = {
  id: string;
  accountId: string;
  companyId: string | null;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  dedupeKey: string | null;
  readAt: string | null;
  createdAt: string;
};

export type NotificationsResponse = { items: InternalNotification[]; total: number; unreadCount: number };

export const notificationsApi = {
  list: (page = 1, perPage = 20, unreadOnly = false) => apiRequest<NotificationsResponse>('/api/notifications', { query: { page, perPage, unreadOnly } }),
  read: (id: string) => apiRequest<{ updated: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  readAll: () => apiRequest<{ updated: number }>('/api/notifications/read-all', { method: 'PATCH' }),
};

export function notificationDestination(item: InternalNotification): string | null {
  const url = item.type === 'MATCH_FOUND' ? item.data?.url : null;
  return typeof url === 'string' && (url === '/oportunidades' || url.startsWith('/oportunidades/')) && !url.startsWith('//') ? url : null;
}

