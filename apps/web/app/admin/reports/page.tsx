'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../../../lib/api';

type Report = { id: string; reason: string; status: string; post: { title: string; body: string }; reporter: { email: string; profile?: { fullName: string } | null } };

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    try {
      const result = await apiRequest<{ reports: Report[] }>('/api/v1/community/reports/list');
      setReports(result.data?.reports ?? []);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to load reports.'); }
  }
  useEffect(() => { void load(); }, []);

  async function update(id: string, status: 'REVIEWED' | 'DISMISSED' | 'ACTIONED') {
    const csrf = decodeURIComponent(document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=') ?? '');
    try {
      const result = await apiRequest('/api/v1/community/reports/' + id, { method: 'PATCH', headers: { 'x-csrf-token': csrf }, body: JSON.stringify({ status }) });
      setMessage(result.message ?? 'Report updated.');
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update report.'); }
  }

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-5xl"><a href="/admin" className="text-sm font-semibold text-indigo-700">← Administration</a><h1 className="mt-5 text-3xl font-semibold text-slate-950">Community moderation</h1><p className="mt-2 text-sm text-slate-600">Review content reported by cohort members.</p>{message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}{error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="mt-8 grid gap-4">{reports.map((report) => <article key={report.id} className="rounded-2xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold text-slate-900">{report.post.title}</h2><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">{report.status}</span></div><p className="mt-2 text-sm text-slate-600">{report.post.body}</p><p className="mt-4 text-xs text-slate-500">Reported by {report.reporter.profile?.fullName ?? report.reporter.email}: {report.reason}</p><div className="mt-5 flex flex-wrap gap-2"><button onClick={() => update(report.id, 'REVIEWED')} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Mark reviewed</button><button onClick={() => update(report.id, 'DISMISSED')} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Dismiss</button><button onClick={() => update(report.id, 'ACTIONED')} className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white">Action taken</button></div></article>)}</div>{!reports.length && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No moderation reports.</div>}</div></main>;
}
