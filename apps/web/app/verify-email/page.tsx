'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthCard } from '../../components/auth-card';
import { API_BASE_URL } from '../../lib/api';

function VerifyEmailContent() {
  const search = useSearchParams();
  const token = search.get('token') ?? '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email address…');

  useEffect(() => {
    let active = true;
    if (!token) {
      setStatus('error');
      setMessage('This verification link is incomplete.');
      return;
    }
    fetch(`${API_BASE_URL}/api/v1/auth/verify-email?token=${encodeURIComponent(token)}`, { credentials: 'include' })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error?.message ?? 'Verification failed.');
        if (active) {
          setStatus('success');
          setMessage(payload?.message ?? 'Your email is verified.');
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setStatus('error');
          setMessage(error instanceof Error ? error.message : 'Verification failed.');
        }
      });
    return () => { active = false; };
  }, [token]);

  return (
    <AuthCard title={status === 'success' ? 'Email verified' : 'Verify your email'} description={message}>
      <div className={status === 'success' ? 'rounded-2xl bg-emerald-50 p-4 text-center text-emerald-700' : status === 'error' ? 'rounded-2xl bg-red-50 p-4 text-center text-red-700' : 'rounded-2xl bg-indigo-50 p-4 text-center text-indigo-700'} role="status">
        {status === 'loading' ? 'Please wait…' : status === 'success' ? '✓ Your account is ready.' : 'The link may have expired. Request a new link or contact support.'}
      </div>
      <a href="/login" className="mt-5 flex h-12 items-center justify-center rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700">Continue to sign in</a>
    </AuthCard>
  );
}

export default function VerifyEmailPage() {
  return <Suspense fallback={<div className="p-12 text-center">Loading verification…</div>}><VerifyEmailContent /></Suspense>;
}
