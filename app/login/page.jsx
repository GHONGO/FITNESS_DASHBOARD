'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import posthog from 'posthog-js';
import { createClient } from '../../lib/supabase/client';
import OAuthButtons from '../../components/OAuthButtons';
import { safeNextPath } from '../../lib/safe-next';
import { useEffect } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const callbackError = params.get('description') || params.get('error');
    if (callbackError) setError(callbackError);
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    posthog.capture('user_signed_in', { method: 'password' });
    router.push(safeNextPath(new URLSearchParams(window.location.search).get('next')));
    router.refresh();
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <button
          type="button"
          className="auth-close"
          onClick={() => router.push('/')}
          aria-label="Close sign-in and return to the home page"
        >
          ×
        </button>
        <div className="brand"><span className="brand-mark"><span /></span><span>FORGE<span>FIT</span></span></div>
        <p className="eyebrow">Member access</p>
        <h1>Welcome back</h1>
        <p>Sign in to continue your training and nutrition plan.</p>
        <OAuthButtons onError={setError} />
        <div className="auth-divider"><span>or use email</span></div>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" /></label>
          {error && <div className="auth-error">{error}</div>}
          <button className="primary-button" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
        </form>
        <span className="auth-switch">New to ForgeFit? <Link href="/signup">Create an account</Link></span>
      </section>
    </main>
  );
}
