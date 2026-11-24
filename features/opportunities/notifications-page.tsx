'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCheck, ChevronLeft, ChevronRight, Megaphone, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSession } from '@/shared/auth/session-context';
import { notificationsApi, notificationDestination, type NotificationsResponse } from './notifications-api';
import { useNotifications } from './notification-context';

const PAGE_SIZE = 20;
export default function NotificationsPage() {
  const { status } = useSession();
  const { markRead, markAllRead } = useNotifications();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [result, setResult] = useState<NotificationsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (status !== 'authenticated') return;
    let active = true;
    notificationsApi.list(page, PAGE_SIZE, unreadOnly).then((data) => { if (active) { setResult(data); setError(null); } }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as notificações.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, unreadOnly, status, version]);
  const reload = () => { setLoading(true); setVersion((value) => value + 1); };
  const run = async (action: () => Promise<void>) => { try { await action(); reload(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar a notificação.'); } };
  return <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold">Notificações</h1><p className="text-sm text-muted-foreground">Avisos e oportunidades da sua conta.</p></div>{status === 'authenticated' && <Button variant="outline" disabled={!result?.unreadCount || loading} onClick={() => void run(markAllRead)}><CheckCheck /> Marcar todas como lidas</Button>}</div>
    {status !== 'authenticated' ? <p className="rounded-xl border p-6">Entre para ver suas notificações. <Link href="/login" className="underline">Entrar</Link></p> : <><label className="mb-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={unreadOnly} onChange={(event) => { setUnreadOnly(event.target.checked); setPage(1); setLoading(true); }} /> Apenas não lidas</label>
      {loading && <p role="status" className="py-4 text-sm text-muted-foreground">Carregando notificações…</p>}
      {error && <div role="alert" className="mb-4 rounded-xl border p-4 text-sm text-destructive">{error} <Button variant="link" onClick={reload}>Tentar novamente</Button></div>}
      {!loading && !error && result?.items.length === 0 && <p className="rounded-xl border p-8 text-center text-muted-foreground">Nenhuma notificação encontrada.</p>}
      {!error && result?.items.map((item) => { const Icon = item.type === 'MATCH_FOUND' ? Sparkles : Megaphone; const destination = notificationDestination(item); return <article key={item.id} className="flex gap-4 border-b py-5"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted"><Icon className="size-5" /></span><div className="min-w-0 flex-1"><div className="flex justify-between gap-3"><h2 className="font-medium">{!item.readAt && <span className="mr-2 inline-block size-2 rounded-full bg-foreground" aria-label="Não lida" />}{item.title}</h2><time dateTime={item.createdAt} className="shrink-0 text-xs text-muted-foreground">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.createdAt))}</time></div><p className="mt-1 text-sm text-muted-foreground">{item.message}</p><div className="mt-3 flex gap-3">{destination && <Link href={destination} onClick={() => { if (!item.readAt) void run(() => markRead(item.id)); }} className="text-sm font-medium underline">Ver oportunidades</Link>}{!item.readAt && <button className="text-sm underline" onClick={() => void run(() => markRead(item.id))}>Marcar como lida</button>}</div></div></article>; })}
      <div className="mt-5 flex items-center justify-between text-sm text-muted-foreground"><span>{result?.total ?? 0} notificações · {result?.unreadCount ?? 0} não lidas</span><div className="flex gap-2"><Button variant="outline" size="icon-sm" aria-label="Página anterior" disabled={page === 1 || loading} onClick={() => { setPage(page - 1); setLoading(true); }}><ChevronLeft /></Button><Button variant="outline" size="icon-sm" aria-label="Próxima página" disabled={loading || page * PAGE_SIZE >= (result?.total ?? 0)} onClick={() => { setPage(page + 1); setLoading(true); }}><ChevronRight /></Button></div></div></>}
  </main>;
}
