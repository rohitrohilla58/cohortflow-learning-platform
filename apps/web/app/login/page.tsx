'use client';

import { useState, type FormEvent } from 'react';
import { AuthCard } from '../../components/auth-card';
import { apiRequest } from '../../lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await apiRequest('/api/v1/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      window.location.assign('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Welcome back" description="Sign in to continue your learning journey.">
      <form onSubmit={submit} className="grid gap-4">
        <label className="grid gap-2 text-sm font-medium text-slate-700">Email address<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" placeholder="you@example.com" /></label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">Password<input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" placeholder="Your password" /></label>
        <div className="flex justify-end"><a href="/forgot-password" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">Forgot password?</a></div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className="h-12 rounded-xl bg-indigo-600 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">New to CohortFlow? <a href="/register" className="font-semibold text-indigo-600">Create an account</a></p>
    </AuthCard>
  );
}
