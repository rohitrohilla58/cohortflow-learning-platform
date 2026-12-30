'use client';

import { useState, type FormEvent } from 'react';
import { AuthCard } from '../../components/auth-card';
import { apiRequest } from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest('/api/v1/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      setMessage(result.message ?? 'If an account exists, reset instructions will be sent.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process the request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Reset your password" description="Enter your account email and we’ll send a reset link if it exists.">
      <form onSubmit={submit} className="grid gap-4">
        <label className="grid gap-2 text-sm font-medium text-slate-700">Email address<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /></label>
        {message && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className="h-12 rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{busy ? 'Sending…' : 'Send reset link'}</button>
      </form>
      <p className="mt-6 text-center text-sm"><a href="/login" className="font-semibold text-indigo-600">Back to sign in</a></p>
    </AuthCard>
  );
}
