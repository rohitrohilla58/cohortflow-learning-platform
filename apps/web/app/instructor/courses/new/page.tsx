'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '../../../../lib/api';

export default function NewCoursePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState('BEGINNER');
  const [weeks, setWeeks] = useState(6);
  const [outcomes, setOutcomes] = useState('Build a practical project\nExplain core concepts');
  const [curriculum, setCurriculum] = useState('Foundations | JavaScript basics; React components\nFull-stack development | Node.js APIs; PostgreSQL data modelling');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const csrf = document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=');
    try {
      const result = await apiRequest<{ course: { id: string } }>('/api/v1/courses', {
        method: 'POST',
        headers: { 'x-csrf-token': decodeURIComponent(csrf ?? '') },
        body: JSON.stringify({
          title,
          shortDescription,
          description,
          difficulty,
          estimatedWeeks: weeks,
          outcomes: outcomes.split('\n').map((value) => value.trim()).filter(Boolean),
        }),
      });
      const id = result.data?.course.id;
      if (id) {
        const modules = curriculum.split('\n').map((line) => {
          const [moduleTitle = '', lessonsText = ''] = line.split('|');
          return {
            title: moduleTitle.trim(),
            lessons: lessonsText.split(';').map((lesson) => lesson.trim()).filter(Boolean).map((lesson, index) => ({
              title: lesson,
              summary: 'Learn ' + lesson.toLowerCase() + ' through practical examples.',
              durationMin: 20,
              isPreview: index === 0,
            })),
          };
        }).filter((module) => module.title && module.lessons.length > 0);
        await apiRequest('/api/v1/courses/' + id + '/curriculum', {
          method: 'PUT',
          headers: { 'x-csrf-token': decodeURIComponent(csrf ?? '') },
          body: JSON.stringify({ modules }),
        });
        await apiRequest('/api/v1/courses/' + id + '/submit', {
          method: 'POST',
          headers: { 'x-csrf-token': decodeURIComponent(csrf ?? '') },
        });
        router.push('/instructor');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save this course.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc] px-5 py-10">
      <div className="mx-auto max-w-3xl">
        <a href="/instructor" className="text-sm font-semibold text-indigo-700">← Instructor workspace</a>
        <div className="mt-7 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <p className="text-xs font-bold tracking-[.18em] text-indigo-600">COURSE BUILDER · STEP {step} OF 3</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Create a programme</h1>
          <ol aria-label="Course builder progress" className="mt-6 flex gap-2">{[1,2,3].map((value) => <li key={value} aria-current={value === step ? "step" : undefined} className={value <= step ? "h-1.5 flex-1 list-none rounded-full bg-indigo-600" : "h-1.5 flex-1 list-none rounded-full bg-slate-100"} />)}</ol>
          <form onSubmit={submit} className="mt-8 grid gap-5">
            {step === 1 && <><label className="grid gap-2 text-sm font-semibold text-slate-700">Programme title<input required minLength={4} maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 font-normal outline-none focus:border-indigo-400" placeholder="e.g. Full-Stack Web Development" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Short description<input required minLength={20} maxLength={240} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 font-normal outline-none focus:border-indigo-400" placeholder="What will learners build or achieve?" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Full description<textarea required minLength={40} maxLength={8000} rows={5} value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-xl border border-slate-200 p-4 font-normal outline-none focus:border-indigo-400" placeholder="Describe the programme, learning approach and outcomes." /></label></>}
            {step === 2 && <><label className="grid gap-2 text-sm font-semibold text-slate-700">Difficulty<select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="h-12 rounded-xl border border-slate-200 bg-white px-4 font-normal"><option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option></select></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Estimated duration (weeks)<input type="number" min={1} max={52} value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className="h-12 rounded-xl border border-slate-200 px-4 font-normal" /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Learning outcomes (one per line)<textarea rows={5} value={outcomes} onChange={(e) => setOutcomes(e.target.value)} className="rounded-xl border border-slate-200 p-4 font-normal" /></label></>}
            {step === 3 && <div className="rounded-2xl bg-slate-50 p-5"><h2 className="font-semibold text-slate-900">Review your programme</h2><p className="mt-3 text-sm font-semibold text-slate-800">{title}</p><p className="mt-1 text-sm text-slate-600">{shortDescription}</p><p className="mt-4 text-xs text-slate-500">{difficulty.toLowerCase()} · {weeks} weeks · {outcomes.split('\n').filter(Boolean).length} outcomes</p><p className="mt-4 text-sm leading-6 text-slate-600">{description}</p><label className="mt-5 grid gap-2 text-sm font-semibold text-slate-700">Curriculum outline (one module per line: Module title | Lesson one; Lesson two)<textarea required rows={5} value={curriculum} onChange={(e) => setCurriculum(e.target.value)} className="rounded-xl border border-slate-200 p-4 font-normal" /></label><p className="mt-4 text-xs leading-5 text-slate-500">Submitting creates the modules and lessons, then sends the programme to an administrator for review. Cohort schedules can be created after approval.</p></div>}
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-5"><button type="button" disabled={step === 1 || busy} onClick={() => setStep((value) => value - 1)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 disabled:opacity-40">Back</button>{step < 3 ? <button type="button" onClick={() => setStep((value) => value + 1)} disabled={step === 1 ? title.length < 4 || shortDescription.length < 20 || description.length < 40 : false} className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">Continue</button> : <button type="submit" disabled={busy} className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Submitting…' : 'Create and submit for review'}</button>}</div>
          </form>
        </div>
      </div>
    </main>
  );
}
