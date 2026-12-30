'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../lib/api';

type Notice = { id: string; title: string; message: string; href?: string | null; readAt?: string | null; createdAt: string };

export default function NotificationsPage() {
  const [items, setItems] = useState<Notice[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const result = await apiRequest<{ items: Notice[]; unread: number }>('/api/v1/notifications/mine');
      setItems(result.data?.items ?? []);
      setUnread(result.data?.unread ?? 0);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to load notifications.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  function csrf() {
    return decodeURIComponent(document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=') ?? '');
  }
  async function markRead(id: string) {
    try {
      await apiRequest(`/api/v1/notifications/${id}/read`, { method: 'PATCH', headers: { 'x-csrf-token': csrf() }, body: '{}' });
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update notification.'); }
  }
  async function markAll() {
    try {
      await apiRequest('/api/v1/notifications/read-all', { method: 'POST', headers: { 'x-csrf-token': csrf() }, body: '{}' });
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update notifications.'); }
  }

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-4xl"><a href="/dashboard" className="text-sm font-semibold text-indigo-700">← Overview</a><div className="mt-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-semibold text-slate-950">Notifications</h1><p className="mt-2 text-sm text-slate-600">{unread} unread updates</p></div><button type="button" onClick={markAll} disabled={!unread} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-40">Mark all as read</button></div>{error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="mt-8 divide-y divide-slate-100 rounded-3xl border border-slate-200 bg-white">{items.map((item) => <article key={item.id} className={item.readAt ? 'p-5' : 'bg-indigo-50/40 p-5'}><div className="flex items-start justify-between gap-4"><div><h2 className="font-semibold text-slate-900">{item.title}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{item.message}</p><p className="mt-2 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()}</p>{item.href && <a href={item.href} className="mt-2 inline-flex text-xs font-semibold text-indigo-700">Open →</a>}</div>{!item.readAt && <button type="button" onClick={() => markRead(item.id)} className="shrink-0 text-xs font-semibold text-indigo-700">Mark read</button>}</div></article>)}</div>{!items.length && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">You’re all caught up.</div>}</div></main>;
}
