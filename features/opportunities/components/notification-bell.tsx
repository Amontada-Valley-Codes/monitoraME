'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useNotifications } from '../notification-context';
import { companyDemoFixture } from '../demo-fixture';
import { unreadNotificationCount, visibleNotifications } from '../notification-repository';
import { NotificationRow } from './notification-item';

const subscribeToHydration = () => () => undefined;
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;
const serverUnreadCount = unreadNotificationCount(
  visibleNotifications(companyDemoFixture.notifications.map((item) => ({ ...item }))),
);

export function NotificationBell() {
  const { notifications, unreadCount } = useNotifications();
  const [open, setOpen] = useState(false);
  const hydrated = useSyncExternalStore(subscribeToHydration, getClientSnapshot, getServerSnapshot);
  const displayedUnreadCount = hydrated ? unreadCount : serverUnreadCount;
  const orderedNotifications = [...notifications].sort(
    (first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notificações, ${displayedUnreadCount} não lidas`}
        >
          <Bell className="size-4" />

          {displayedUnreadCount > 0 && (
            <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
              {displayedUnreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        className="w-[min(23rem,calc(100vw-1rem))] overflow-hidden p-0"
      >
        <div className="flex justify-end border-b px-2 py-1.5">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setOpen(false)}
            aria-label="Fechar notificações"
          >
            <X />
          </Button>
        </div>

        <div
          data-native-scroll
          data-lenis-prevent
          className="max-h-[min(24rem,calc(100dvh-10rem))] touch-pan-y overflow-y-auto overscroll-contain"
          aria-label={`Notificações recentes, ${unreadCount} não lidas`}
        >
          {orderedNotifications.map((item) => (
            <NotificationRow
              key={item.id}
              item={item}
              compact
              onNavigate={() => setOpen(false)}
            />
          ))}
        </div>

        <div className="border-t p-2">
          <Button asChild className="h-9 w-full" variant="ghost">
            <Link href="/oportunidades/notificacoes" onClick={() => setOpen(false)}>
              Abrir central de notificações
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
