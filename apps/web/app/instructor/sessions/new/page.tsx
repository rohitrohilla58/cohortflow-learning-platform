'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../../../lib/api';

type Cohort = { id: string; name: string };
type Course = { id: string; title: string; cohorts: Cohort[] };

export default function NewSessionPage() {
  const [cohorts, setCohorts] = useState<(Cohort & { courseTitle: string })[]>([]);
  const [cohortId, setCohortId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [startsAt, setStartsAt] = useState('2027-02-02T17:00');
  const [endsAt, setEndsAt] = useState('2027-02-02T18:00');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ courses: Course[] }>('/api/v1/courses/mine/list')
      .then((result) => {
        const all = (result.data?.courses ?? []).flatMap((course) => course.cohorts.map((cohort) => ({ ...cohort, courseTitle: course.title })));
        setCohorts(all);
        if (all[0]) setCohortId(all[0].id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load cohorts.'));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const csrf = decodeURIComponent(document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=') ?? '');
    try {
      const result = await apiRequest('/api/v1/sessions/cohorts/' + cohortId, {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
        body: JSON.stringify({ title, description, meetingUrl, startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString() }),
      });
      setMessage(result.message ?? 'Session scheduled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to schedule session.');
    }
  }

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-3xl"><a href="/instructor" className="text-sm font-semibold text-indigo-700">← Instructor workspace</a><section className="mt-6 rounded-3xl border border-slate-200 bg-white p-8"><p className="text-xs font-bold tracking-[.18em] text-indigo-600">LIVE LEARNING</p><h1 className="mt-3 text-3xl font-semibold text-slate-950">Schedule a live session</h1><form onSubmit={submit} className="mt-7 grid gap-4"><label className="grid gap-2 text-sm font-semibold text-slate-700">Cohort<select required value={cohortId} onChange={(e) => setCohortId(e.target.value)} className="h-12 rounded-xl border border-slate-200 bg-white px-3 font-normal">{cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.courseTitle} — {cohort.name}</option>)}</select></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Session title<input required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Description<textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-xl border border-slate-200 p-4 font-normal" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Google Meet / Zoom link<input required type="url" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-3 font-normal" placeholder="https://meet.google.com/..." /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Starts<input required type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Ends<input required type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-3 font-normal" /></label>{message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<button type="submit" disabled={!cohortId || !title || !meetingUrl} className="h-12 rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">Schedule session</button></form></section></div></main>;
}
