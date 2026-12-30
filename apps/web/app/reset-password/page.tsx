'use client';

import { Suspense, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthCard } from '../../components/auth-card';
import { apiRequest } from '../../lib/api';

function ResetPasswordForm() {
  const search = useSearchParams();
  const token = search.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest('/api/v1/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) });
      setMessage(result.message ?? 'Password updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Choose a new password" description="Your new password must contain at least 12 characters.">
      <form onSubmit={submit} className="grid gap-4">
        <label className="grid gap-2 text-sm font-medium text-slate-700">New password<input required type="password" minLength={12} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl border border-slate-200 px-4 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /></label>
        {message && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={!token || busy} className="h-12 rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{busy ? 'Updating…' : 'Update password'}</button>
      </form>
      <p className="mt-6 text-center text-sm"><a href="/login" className="font-semibold text-indigo-600">Back to sign in</a></p>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<div className="p-12 text-center">Loading reset form…</div>}><ResetPasswordForm /></Suspense>;
}
