'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../../../lib/api';

type Option = { id: string; label: string };
type Question = { id: string; prompt: string; kind: string; points: number; options: Option[] };
type Quiz = { id: string; title: string; timeLimitMin?: number | null; passPercent: number; questions: Question[] };
type Cohort = { id: string; name: string; course: { title: string } };

export default function StudentQuizzesPage() {
  const [quizzes, setQuizzes] = useState<(Quiz & { cohortName: string; courseTitle: string })[]>([]);
  const [active, setActive] = useState<Quiz | null>(null);
  const [attemptId, setAttemptId] = useState('');
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [result, setResult] = useState<{ score: number; maximum: number; passed: boolean } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const enrolled = await apiRequest<{ enrolments: { cohort: Cohort }[] }>('/api/v1/cohorts/mine/list');
        const cohorts = enrolled.data?.enrolments.map((item) => item.cohort) ?? [];
        const responses = await Promise.all(cohorts.map((cohort) => apiRequest<{ quizzes: Quiz[] }>(`/api/v1/quizzes/cohorts/${cohort.id}`)));
        setQuizzes(responses.flatMap((response, index) => { const cohort = cohorts[index]; return cohort ? (response.data?.quizzes ?? []).map((quiz) => ({ ...quiz, cohortName: cohort.name, courseTitle: cohort.course.title })) : []; }));
      } catch (err) { setError(err instanceof Error ? err.message : 'Unable to load quizzes.'); }
    }
    void load();
  }, []);

  function csrf() {
    return decodeURIComponent(document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=') ?? '');
  }

  async function start(quiz: Quiz) {
    try {
      const response = await apiRequest<{ attempt: { id: string } }>(`/api/v1/quizzes/${quiz.id}/start`, { method: 'POST', headers: { 'x-csrf-token': csrf() }, body: '{}' });
      setAttemptId(response.data?.attempt.id ?? '');
      setActive(quiz);
      setAnswers({});
      setResult(null);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to start quiz.'); }
  }

  async function submit() {
    try {
      const response = await apiRequest<{ result: { score: number; maximum: number; passed: boolean } }>(`/api/v1/quizzes/attempts/${attemptId}/submit`, {
        method: 'POST', headers: { 'x-csrf-token': csrf() }, body: JSON.stringify({ answers }),
      });
      setResult(response.data?.result ?? null);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to submit quiz.'); }
  }

  function choose(question: Question, optionId: string, checked: boolean) {
    setAnswers((current) => {
      if (question.kind === 'MULTIPLE') {
        const selected = Array.isArray(current[question.id]) ? current[question.id] as string[] : [];
        return { ...current, [question.id]: checked ? [...selected, optionId] : selected.filter((id) => id !== optionId) };
      }
      return { ...current, [question.id]: optionId };
    });
  }

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-5xl"><a href="/dashboard" className="text-sm font-semibold text-indigo-700">← Overview</a><h1 className="mt-5 text-3xl font-semibold text-slate-950">Quizzes</h1><p className="mt-2 text-sm text-slate-600">Check your understanding and track assessment results.</p>{error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {active ? <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-7"><div className="flex justify-between gap-3"><h2 className="text-xl font-semibold text-slate-950">{active.title}</h2><button type="button" onClick={() => setActive(null)} className="text-sm font-semibold text-indigo-700">Back</button></div>{active.questions.map((question, index) => <div key={question.id} className="mt-7 border-t border-slate-100 pt-5"><p className="text-xs font-bold text-indigo-600">QUESTION {index + 1} · {question.points} POINTS</p><h3 className="mt-2 font-semibold text-slate-900">{question.prompt}</h3><div className="mt-4 grid gap-2">{question.options.map((option) => <label key={option.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700"><input type={question.kind === 'MULTIPLE' ? 'checkbox' : 'radio'} name={question.id} checked={Array.isArray(answers[question.id]) ? (answers[question.id] as string[]).includes(option.id) : answers[question.id] === option.id} onChange={(e) => choose(question, option.id, e.target.checked)} className="size-4 accent-indigo-600" />{option.label}</label>)}</div></div>)}{result ? <div className="mt-7 rounded-2xl bg-emerald-50 p-5"><p className="font-semibold text-emerald-800">Your score: {result.score} / {result.maximum}</p><p className="mt-1 text-sm text-emerald-700">{result.passed ? 'You passed this quiz.' : 'Review the lessons and try again when another attempt is available.'}</p></div> : <button type="button" onClick={submit} className="mt-7 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white">Submit answers</button>}</section> : <div className="mt-8 grid gap-4 md:grid-cols-2">{quizzes.map((quiz) => <article key={quiz.id} className="rounded-2xl border border-slate-200 bg-white p-6"><p className="text-xs font-semibold text-indigo-600">{quiz.courseTitle} · {quiz.cohortName}</p><h2 className="mt-2 text-lg font-semibold text-slate-950">{quiz.title}</h2><p className="mt-2 text-sm text-slate-500">{quiz.questions.length} questions · {quiz.timeLimitMin ? `${quiz.timeLimitMin} minutes` : 'No time limit'} · Pass mark {quiz.passPercent}%</p><button type="button" onClick={() => start(quiz)} className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white">Start quiz</button></article>)}</div>}
    {!active && quizzes.length === 0 && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No quizzes have been published for your cohorts yet.</div>}
  </div></main>;
}
