'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../../../lib/api';

type Cohort = { id: string; name: string; course: { title: string } };
type Assignment = { id: string; title: string; instructions: string; dueAt: string; maxMarks: number; allowLate: boolean };

export default function StudentAssignmentsPage() {
  const [items, setItems] = useState<{ assignment: Assignment; cohort: Cohort }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const result = await apiRequest<{ enrolments: { cohort: Cohort }[] }>('/api/v1/cohorts/mine/list');
        const cohorts = result.data?.enrolments.map((item) => item.cohort) ?? [];
        const responses = await Promise.all(cohorts.map((cohort) => apiRequest<{ assignments: Assignment[] }>('/api/v1/assignments/cohorts/' + cohort.id)));
        setItems(responses.flatMap((response, index) => { const cohort = cohorts[index]; return cohort ? (response.data?.assignments ?? []).map((assignment) => ({ assignment, cohort })) : []; }));
      } catch (err) { setError(err instanceof Error ? err.message : 'Unable to load assignments.'); }
      finally { setLoading(false); }
    }
    void load();
  }, []);

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-5xl"><a href="/dashboard" className="text-sm font-semibold text-indigo-700">← Overview</a><h1 className="mt-5 text-3xl font-semibold text-slate-950">Assignments</h1><p className="mt-2 text-sm text-slate-600">Practical work from your active cohorts.</p>{loading && <p className="mt-8 text-sm text-slate-500">Loading assignments…</p>}{error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{!loading && !items.length && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No assignments have been published for your cohorts yet.</div>}<div className="mt-8 grid gap-4">{items.map(({ assignment, cohort }) => <article key={assignment.id} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold text-indigo-600">{cohort.course.title} · {cohort.name}</p><h2 className="mt-2 text-lg font-semibold text-slate-950">{assignment.title}</h2><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{assignment.instructions}</p><div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500"><span>Due {new Date(assignment.dueAt).toLocaleString()}</span><span>Maximum {assignment.maxMarks} marks</span><a href={'/dashboard/assignments/' + assignment.id + '/submit'} className="font-semibold text-indigo-700">Open assignment →</a></div></article>)}</div></div></main>;
}
