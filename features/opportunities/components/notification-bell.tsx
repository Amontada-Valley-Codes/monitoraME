'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, Megaphone, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useSession } from '@/shared/auth/session-context';
import { useNotifications } from '../notification-context';
import { notificationDestination, type InternalNotification } from '../notifications-api';
import { useState } from 'react';

function timeLabel(value: string) {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date);
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date);
}

export function NotificationBell() {
  const { status } = useSession();
  const router = useRouter();
  const { notifications, unreadCount, loading, error, refresh, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const readAll = async () => { setBusy(true); try { await markAllRead(); } catch {} finally { setBusy(false); } };
  const read = async (item: InternalNotification) => { setBusy(true); try { if (!item.readAt) await markRead(item.id); const destination = notificationDestination(item); if (destination) { setOpen(false); router.push(destination); } } catch {} finally { setBusy(false); } };
  return <Popover open={open} onOpenChange={(next) => { setOpen(next); if (next && status === 'authenticated') void refresh(); }}>
    <PopoverTrigger asChild><Button variant="ghost" size="icon" className="relative size-11 rounded-xl border bg-muted/40" aria-label={`Notificações, ${unreadCount} não lidas`}>
      <Bell className="size-5" />{status === 'authenticated' && unreadCount > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-foreground px-1 text-xs font-bold leading-5 text-background">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </Button></PopoverTrigger>
    <PopoverContent align="end" className="w-[min(28rem,calc(100vw-1rem))] gap-0 overflow-hidden rounded-xl p-0 shadow-lg">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3"><h2 className="text-base font-medium">Notificações</h2>{status === 'authenticated' && <Button variant="ghost" size="sm" disabled={!unreadCount || busy} onClick={readAll} className="h-8 px-2 text-xs font-normal">Marcar todas como lidas <CheckCheck className="ml-1 size-3.5" /></Button>}</div>
      {status !== 'authenticated' ? <div className="p-4 text-center text-sm text-muted-foreground">Entre para ver suas notificações. <Link href="/login" className="font-medium text-foreground underline">Entrar</Link></div> : <div data-native-scroll data-lenis-prevent className="max-h-[min(24rem,calc(100dvh-9rem))] overflow-y-auto overscroll-contain" aria-live="polite">
        {loading && notifications.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Carregando notificações…</p> : error && notifications.length === 0 ? <div className="p-4 text-sm text-destructive">{error}<Button variant="link" onClick={() => void refresh()}>Tentar novamente</Button></div> : notifications.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Nenhuma notificação por enquanto.</p> : notifications.slice(0, 5).map((item) => { const destination = notificationDestination(item); const Icon = item.type === 'MATCH_FOUND' ? Sparkles : Megaphone; return <div key={item.id} className="relative flex min-h-18 items-center gap-3 border-b px-4 py-3 last:border-b-0 hover:bg-muted/40">
          <span className="absolute left-2 size-1.5 rounded-full bg-foreground" hidden={Boolean(item.readAt)} aria-label="Não lida" />
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted"><Icon className="size-4" aria-hidden /></span>
          <button type="button" disabled={busy} onClick={() => void read(item)} className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-ring"><span className="block truncate text-sm font-medium">{item.title}</span><span className="block truncate text-xs text-muted-foreground">{item.message}</span></button>
          <time dateTime={item.createdAt} className="shrink-0 text-xs text-muted-foreground">{timeLabel(item.createdAt)}</time>
          {destination && <span className="sr-only">Abre as oportunidades compatíveis</span>}
        </div>; })}
      </div>}
      <Link href="/oportunidades/notificacoes" onClick={() => setOpen(false)} className="block border-t px-4 py-3 text-center text-sm font-medium hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring">Ver todas as notificações</Link>
    </PopoverContent>
  </Popover>;
}
