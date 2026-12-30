'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../../../lib/api';

type Cohort = { id: string; name: string; course: { title: string } };
type Enrolment = { cohort: Cohort };
type Session = { id: string; title: string; description?: string | null; startsAt: string; endsAt: string; status: string };

export default function LiveClassesPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const enrolled = await apiRequest<{ enrolments: Enrolment[] }>('/api/v1/cohorts/mine/list');
        const cohorts = enrolled.data?.enrolments.map((item) => item.cohort) ?? [];
        const results = await Promise.all(cohorts.map((cohort) => apiRequest<{ sessions: Session[] }>('/api/v1/sessions/cohorts/' + cohort.id)));
        setSessions(results.flatMap((result) => result.data?.sessions ?? []).sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load live classes.');
      } finally { setLoading(false); }
    }
    void load();
  }, []);

  async function join(sessionId: string) {
    try {
      const result = await apiRequest<{ meetingUrl: string }>('/api/v1/sessions/' + sessionId + '/join');
      if (result.data?.meetingUrl) window.location.assign(result.data.meetingUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'This session cannot be joined yet.');
    }
  }

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-5xl"><a href="/dashboard" className="text-sm font-semibold text-indigo-700">← Overview</a><h1 className="mt-5 text-3xl font-semibold text-slate-950">Live classes</h1><p className="mt-2 text-sm text-slate-600">Your upcoming cohort sessions and recordings.</p>{loading && <p className="mt-8 text-sm text-slate-500">Loading sessions…</p>}{error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{!loading && sessions.length === 0 && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No sessions are scheduled for your enrolled cohorts yet.</div>}<div className="mt-8 grid gap-4">{sessions.map((session) => <article key={session.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"><div><h2 className="font-semibold text-slate-900">{session.title}</h2><p className="mt-1 text-sm text-slate-500">{new Date(session.startsAt).toLocaleString()} – {new Date(session.endsAt).toLocaleTimeString()}</p><span className="mt-2 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{session.status}</span></div><button type="button" onClick={() => join(session.id)} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">Join class</button></article>)}</div></div></main>;
}
