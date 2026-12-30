'use client';

import { useState, type FormEvent } from 'react';
import { AuthCard } from '../../components/auth-card';
import { apiRequest } from '../../lib/api';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const result = await apiRequest('/api/v1/auth/register', { method: 'POST', body: JSON.stringify({ fullName, email, password }) });
      setMessage(result.message ?? 'Account created. Check your email to verify your account.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create your account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Create your account" description="Start learning with a cohort that keeps you moving.">
      <form onSubmit={submit} className="grid gap-4">
        <label className="grid gap-2 text-sm font-medium text-slate-700">Full name<input required minLength={2} maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" placeholder="Your name" /></label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">Email address<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" placeholder="you@example.com" /></label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">Password<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" placeholder="At least 12 characters" /><span className="text-xs font-normal text-slate-400">Use at least 12 characters.</span></label>
        {message && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className="h-12 rounded-xl bg-indigo-600 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60">{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">Already registered? <a href="/login" className="font-semibold text-indigo-600">Sign in</a></p>
    </AuthCard>
  );
}
