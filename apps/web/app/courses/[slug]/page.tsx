'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { SiteHeader } from '../../../components/site-header';
import { SiteFooter } from '../../../components/site-footer';
import { apiRequest } from '../../../lib/api';

type Course = {
  id: string; title: string; shortDescription: string; description: string; difficulty: string; estimatedWeeks: number;
  pricePaise: number; currency: string; outcomes: string[]; prerequisites: string[];
  category?: { name: string } | null;
  instructor?: { profile?: { fullName?: string | null; bio?: string | null } | null } | null;
  modules: { id: string; title: string; lessons: { id: string; title: string; summary?: string | null; durationMin: number; isPreview: boolean }[] }[];
  cohorts: { id: string; name: string; startsAt: string; endsAt: string; enrolmentEndsAt: string; capacity: number; _count: { enrolments: number }; instructor?: { profile?: { fullName?: string | null } | null } | null }[];
  reviews: { id: string; rating: number; comment?: string | null; student?: { profile?: { fullName?: string | null } | null } | null }[];
};

export default function CourseDetailPage() {
  const params = useParams<{ slug: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [paymentEnrolmentId, setPaymentEnrolmentId] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    apiRequest<{ course: Course }>('/api/v1/courses/' + encodeURIComponent(params.slug))
      .then((result) => setCourse(result.data?.course ?? null))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load this programme.'))
      .finally(() => setLoading(false));
  }, [params.slug]);

  function csrf() {
    return decodeURIComponent(document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=') ?? '');
  }

  async function enrol(cohortId: string) {
    setBusy(cohortId); setError(''); setMessage('');
    try {
      const result = await apiRequest<{ enrolment: { id: string; status: string }; requiresPayment?: boolean }>('/api/v1/cohorts/' + cohortId + '/enrol', {
        method: 'POST', headers: { 'x-csrf-token': csrf() }, body: JSON.stringify({ idempotencyKey: crypto.randomUUID() }),
      });
      if (result.data?.requiresPayment || result.data?.enrolment.status === 'PENDING') setPaymentEnrolmentId(result.data.enrolment.id);
      else setMessage(result.message ?? 'You are enrolled in this cohort.');
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Unable to enrol.';
      setError(text.toLowerCase().includes('unauth') || text.toLowerCase().includes('session') ? 'Please sign in as a student before enrolling.' : text);
    } finally { setBusy(''); }
  }

  async function simulate(outcome: 'SUCCESS' | 'FAILED' | 'CANCELLED') {
    if (!paymentEnrolmentId) return;
    setBusy(outcome); setError('');
    try {
      const result = await apiRequest('/api/v1/payments/enrolments/' + paymentEnrolmentId + '/simulate', {
        method: 'POST', headers: { 'x-csrf-token': csrf() }, body: JSON.stringify({ outcome }),
      });
      setMessage(result.message ?? 'Payment result recorded.');
      setPaymentEnrolmentId('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to process simulated payment.'); }
    finally { setBusy(''); }
  }

  const money = (paise: number) => paise === 0 ? 'Free' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: course?.currency ?? 'INR' }).format(paise / 100);

  return <div className="min-h-screen"><SiteHeader /><main className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
    {loading && <p className="text-sm text-slate-500">Loading programme…</p>}
    {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</p>}
    {paymentEnrolmentId && <section className="mb-7 rounded-2xl border border-indigo-200 bg-indigo-50 p-5"><h2 className="font-semibold text-indigo-950">Simulated payment</h2><p className="mt-1 text-sm text-indigo-800">This portfolio project does not process real money. Choose a test outcome to complete your enrolment.</p><div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => simulate('SUCCESS')} disabled={busy !== ''} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white">Simulate success</button><button type="button" onClick={() => simulate('FAILED')} disabled={busy !== ''} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700">Simulate failure</button><button type="button" onClick={() => simulate('CANCELLED')} disabled={busy !== ''} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700">Cancel</button></div></section>}
    {course && <><div className="grid gap-10 lg:grid-cols-[1fr_340px]"><div><p className="text-xs font-bold tracking-[.2em] text-indigo-600">{course.category?.name ?? 'LEARNING PROGRAMME'}</p><h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 md:text-5xl">{course.title}</h1><p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">{course.shortDescription}</p><div className="mt-6 flex flex-wrap gap-2 text-xs text-slate-500"><span className="rounded-full bg-slate-100 px-3 py-2">{course.difficulty}</span><span className="rounded-full bg-slate-100 px-3 py-2">{course.estimatedWeeks} weeks</span><span className="rounded-full bg-slate-100 px-3 py-2">{course.modules.length} modules</span></div><section className="mt-10"><h2 className="text-2xl font-semibold text-slate-950">About this programme</h2><p className="mt-4 whitespace-pre-wrap text-sm leading-8 text-slate-600">{course.description}</p></section><section className="mt-10"><h2 className="text-2xl font-semibold text-slate-950">What you will learn</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{course.outcomes.map((outcome, index) => <li key={index} className="flex gap-3 rounded-xl bg-white p-4 text-sm text-slate-700"><span className="font-bold text-emerald-600">✓</span>{outcome}</li>)}</ul></section><section className="mt-10"><h2 className="text-2xl font-semibold text-slate-950">Syllabus</h2><div className="mt-4 grid gap-3">{course.modules.map((module, index) => <article key={module.id} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-indigo-600">MODULE {index + 1}</p><h3 className="mt-1 font-semibold text-slate-900">{module.title}</h3><div className="mt-3 grid gap-2">{module.lessons.map((lesson) => <div key={lesson.id} className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2 text-sm"><span className="text-slate-700">{lesson.title} {lesson.isPreview && <span className="ml-2 text-[10px] font-semibold text-emerald-700">PREVIEW</span>}</span><span className="shrink-0 text-xs text-slate-400">{lesson.durationMin} min</span></div>)}</div></article>)}</div></section>{course.prerequisites.length > 0 && <section className="mt-10"><h2 className="text-xl font-semibold text-slate-950">Prerequisites</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">{course.prerequisites.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}<section className="mt-10"><h2 className="text-2xl font-semibold text-slate-950">Learner reviews</h2>{course.reviews.length ? <div className="mt-4 grid gap-3">{course.reviews.map((review) => <article key={review.id} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="font-semibold text-slate-900">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</p><p className="mt-2 text-sm text-slate-600">{review.comment}</p><p className="mt-3 text-xs text-slate-400">{review.student?.profile?.fullName ?? 'Learner'}</p></article>)}</div> : <p className="mt-3 text-sm text-slate-500">Reviews will appear after learners complete this programme.</p>}</section></div>
    <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5"><p className="text-xs font-bold tracking-[.16em] text-indigo-600">PROGRAMME DETAILS</p><p className="mt-3 text-3xl font-semibold text-slate-950">{money(course.pricePaise)}</p><p className="mt-1 text-xs text-slate-500">Per cohort enrolment</p><div className="mt-6 border-t border-slate-100 pt-5"><h2 className="font-semibold text-slate-900">Upcoming cohorts</h2><div className="mt-4 grid gap-4">{course.cohorts.map((cohort) => <article key={cohort.id} className="rounded-2xl bg-slate-50 p-4"><h3 className="font-semibold text-slate-900">{cohort.name}</h3><p className="mt-2 text-xs text-slate-500">Starts {new Date(cohort.startsAt).toLocaleDateString()}</p><p className="mt-1 text-xs text-slate-500">Instructor: {cohort.instructor?.profile?.fullName ?? 'Course instructor'}</p><p className="mt-1 text-xs text-slate-500">{Math.max(0, cohort.capacity - cohort._count.enrolments)} seats remaining</p><button type="button" onClick={() => enrol(cohort.id)} disabled={busy !== '' || cohort.capacity <= cohort._count.enrolments} className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-3 text-xs font-semibold text-white disabled:opacity-40">{busy === cohort.id ? 'Enrolling…' : 'Enrol in this cohort'}</button></article>)}</div>{!course.cohorts.length && <p className="mt-3 text-sm text-slate-500">No open cohorts at the moment.</p>}</div><p className="mt-6 text-xs leading-5 text-slate-400">Enrolment is subject to cohort capacity and deadline. Paid courses use the clearly labelled simulated payment provider in this demo.</p></aside></div></>}
  </main><SiteFooter /></div>;
}
