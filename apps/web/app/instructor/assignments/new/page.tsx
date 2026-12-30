'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../../../lib/api';

type Cohort = { id: string; name: string; courseId: string };
type Course = { id: string; title: string; cohorts: Cohort[] };

export default function NewAssignmentPage() {
  const [cohorts, setCohorts] = useState<(Cohort & { courseTitle: string })[]>([]);
  const [cohortId, setCohortId] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueAt, setDueAt] = useState('2027-02-15T18:00');
  const [maxMarks, setMaxMarks] = useState(100);
  const [allowLate, setAllowLate] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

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
    const cohort = cohorts.find((item) => item.id === cohortId);
    if (!cohort) return;
    const csrf = decodeURIComponent(document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=') ?? '');
    try {
      const result = await apiRequest('/api/v1/assignments/cohorts/' + cohortId, {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
        body: JSON.stringify({ courseId: cohort.courseId, title, instructions, dueAt: new Date(dueAt).toISOString(), maxMarks, allowLate }),
      });
      setMessage(result.message ?? 'Assignment created.');
      setTitle('');
      setInstructions('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to create assignment.'); }
  }

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-3xl"><a href="/instructor" className="text-sm font-semibold text-indigo-700">← Instructor workspace</a><section className="mt-6 rounded-3xl border border-slate-200 bg-white p-8"><p className="text-xs font-bold tracking-[.18em] text-indigo-600">ASSIGNMENT DESIGN</p><h1 className="mt-3 text-3xl font-semibold text-slate-950">Create an assignment</h1><form onSubmit={submit} className="mt-7 grid gap-4"><label className="grid gap-2 text-sm font-semibold text-slate-700">Cohort<select required value={cohortId} onChange={(e) => setCohortId(e.target.value)} className="h-12 rounded-xl border border-slate-200 bg-white px-3 font-normal">{cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.courseTitle} — {cohort.name}</option>)}</select></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Title<input required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Instructions<textarea required minLength={20} rows={6} value={instructions} onChange={(e) => setInstructions(e.target.value)} className="rounded-xl border border-slate-200 p-4 font-normal" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Deadline<input required type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Maximum marks<input required type="number" min={1} value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value))} className="h-12 rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="flex items-center gap-3 text-sm text-slate-700"><input type="checkbox" checked={allowLate} onChange={(e) => setAllowLate(e.target.checked)} className="size-4 accent-indigo-600" />Allow late submissions</label>{message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<button type="submit" disabled={!cohortId || !title || instructions.length < 20} className="h-12 rounded-xl bg-indigo-600 font-semibold text-white disabled:opacity-50">Publish assignment</button></form></section></div></main>;
}
