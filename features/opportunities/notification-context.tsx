'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSession } from '@/shared/auth/session-context';
import { notificationsApi, type InternalNotification } from './notifications-api';

type ContextValue = {
  notifications: InternalNotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
};
const NotificationContext = createContext<ContextValue | null>(null);

export function OpportunityDemoProvider({ children }: { children: ReactNode }) {
  const { status, account } = useSession();
  const [notifications, setNotifications] = useState<InternalNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    if (status !== 'authenticated') return;
    setLoading(true);
    setError(null);
    try {
      const result = await notificationsApi.list(1, 20);
      setNotifications(result.items);
      setUnreadCount(result.unreadCount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'NÃ£o foi possÃ­vel carregar as notificaÃ§Ãµes.');
    } finally {
      setLoading(false);
    }
  }, [status]);
  useEffect(() => {
    if (status === 'authenticated') queueMicrotask(() => { setNotifications([]); setUnreadCount(0); void refresh(); });
    else queueMicrotask(() => { setNotifications([]); setUnreadCount(0); setError(null); });
  }, [refresh, status, account?.id]);
  const markRead = useCallback(async (id: string) => {
    try {
      await notificationsApi.read(id);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'NÃ£o foi possÃ­vel marcar como lida.');
      throw cause;
    }
  }, [refresh]);
  const markAllRead = useCallback(async () => {
    try {
      await notificationsApi.readAll();
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'NÃ£o foi possÃ­vel marcar todas como lidas.');
      throw cause;
    }
  }, [refresh]);
  const value = useMemo(() => ({ notifications, unreadCount, loading, error, refresh, markRead, markAllRead }), [notifications, unreadCount, loading, error, refresh, markRead, markAllRead]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const value = useContext(NotificationContext);
  if (!value) throw new Error('NotificationContext ausente');
  return value;
}
