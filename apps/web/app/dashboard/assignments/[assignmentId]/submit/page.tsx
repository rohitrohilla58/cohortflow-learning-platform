'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '../../../../../lib/api';

export default function SubmitAssignmentPage() {
  const params = useParams<{ assignmentId: string }>();
  const router = useRouter();
  const [textContent, setTextContent] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    const csrf = decodeURIComponent(document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=') ?? '');
    try {
      const result = await apiRequest('/api/v1/assignments/' + params.assignmentId + '/submissions', {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
        body: JSON.stringify({ textContent, externalUrl: externalUrl || undefined }),
      });
      setMessage(result.message ?? 'Submission saved.');
      window.setTimeout(() => router.push('/dashboard/assignments'), 700);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to submit assignment.'); }
    finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-3xl"><a href="/dashboard/assignments" className="text-sm font-semibold text-indigo-700">← Assignments</a><section className="mt-6 rounded-3xl border border-slate-200 bg-white p-8"><p className="text-xs font-bold tracking-[.18em] text-indigo-600">LEARNER SUBMISSION</p><h1 className="mt-3 text-3xl font-semibold text-slate-950">Submit your work</h1><p className="mt-2 text-sm leading-6 text-slate-600">Share a written response, project summary or GitHub repository link.</p><form onSubmit={submit} className="mt-7 grid gap-5"><label className="grid gap-2 text-sm font-semibold text-slate-700">Written response<textarea rows={7} value={textContent} onChange={(e) => setTextContent(e.target.value)} className="rounded-xl border border-slate-200 p-4 font-normal" placeholder="Describe what you built and the decisions you made." /></label><label className="grid gap-2 text-sm font-semibold text-slate-700">Project URL<input type="url" value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 font-normal" placeholder="https://github.com/username/project" /></label>{message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<button type="submit" disabled={busy || (!textContent.trim() && !externalUrl)} className="h-12 rounded-xl bg-indigo-600 font-semibold text-white disabled:opacity-50">{busy ? 'Submitting…' : 'Submit assignment'}</button></form></section></div></main>;
}
