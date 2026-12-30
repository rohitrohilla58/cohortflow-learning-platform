'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../../../lib/api';

type Cohort = { id: string; name: string; courseId: string };
type Course = { id: string; title: string; cohorts: Cohort[] };
const optionKeys = ['option-a', 'option-b', 'option-c', 'option-d'] as const;
const optionKeys = ['option-a', 'option-b', 'option-c', 'option-d'] as const;

export default function NewQuizPage() {
  const [cohorts, setCohorts] = useState<(Cohort & { courseTitle: string })[]>([]);
  const [cohortId, setCohortId] = useState('');
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correct, setCorrect] = useState(0);
  const [timeLimitMin, setTimeLimitMin] = useState(15);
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
      const result = await apiRequest('/api/v1/quizzes/cohorts/' + cohortId, {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
        body: JSON.stringify({
          courseId: cohort.courseId,
          title,
          timeLimitMin,
          questions: [{ prompt, kind: 'SINGLE', points: 1, options: options.map((label, index) => ({ label, isCorrect: index === correct })) }],
        }),
      });
      setMessage(result.message ?? 'Quiz created.');
      setTitle('');
      setPrompt('');
      setOptions(['', '', '', '']);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to create quiz.'); }
  }

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-3xl"><a href="/instructor" className="text-sm font-semibold text-indigo-700">← Instructor workspace</a><section className="mt-6 rounded-3xl border border-slate-200 bg-white p-8"><p className="text-xs font-bold tracking-[.18em] text-indigo-600">ASSESSMENT BUILDER</p><h1 className="mt-3 text-3xl font-semibold text-slate-950">Create a quiz</h1><p className="mt-2 text-sm text-slate-600">This first builder creates a single-choice quiz. The API also supports multiple-choice questions.</p><form onSubmit={submit} className="mt-7 grid gap-4"><label className="grid gap-2 text-sm font-semibold text-slate-700">Cohort<select required value={cohortId} onChange={(e) => setCohortId(e.target.value)} className="h-12 rounded-xl border border-slate-200 bg-white px-3 font-normal">{cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.courseTitle} — {cohort.name}</option>)}</select></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Quiz title<input required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Question<textarea required minLength={5} rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="rounded-xl border border-slate-200 p-4 font-normal" /></label>{options.map((option, index) => <div key={optionKeys[index]} className="flex items-center gap-3"><input required value={option} onChange={(e) => setOptions((current) => current.map((item, i) => i === index ? e.target.value : item))} className="h-11 flex-1 rounded-xl border border-slate-200 px-3 text-sm" placeholder={'Option ' + (index + 1)} /><label className="flex items-center gap-1 text-xs text-slate-500"><input type="radio" checked={correct === index} onChange={() => setCorrect(index)} />Correct</label></div>)}<label className="grid gap-2 text-sm font-semibold text-slate-700">Time limit (minutes)<input type="number" min={1} max={240} value={timeLimitMin} onChange={(e) => setTimeLimitMin(Number(e.target.value))} className="h-12 rounded-xl border border-slate-200 px-3 font-normal" /></label>{message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<button type="submit" disabled={!cohortId || !title || !prompt || options.some((item) => !item.trim())} className="h-12 rounded-xl bg-indigo-600 font-semibold text-white disabled:opacity-50">Create quiz</button></form></section></div></main>;
}
