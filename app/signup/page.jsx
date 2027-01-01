'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import posthog from 'posthog-js';
import { createClient } from '../../lib/supabase/client';
import OAuthButtons from '../../components/OAuthButtons';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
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
    setMessage('');
    setLoading(true);
    const supabase = createClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    posthog.capture('user_signed_up', { method: 'password' });
    setMessage('Check your email to confirm your account.');
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <button
          type="button"
          className="auth-close"
          onClick={() => router.push('/')}
          aria-label="Close account creation and return to the home page"
        >
          ×
        </button>
        <div className="brand"><span className="brand-mark"><span /></span><span>FORGE<span>FIT</span></span></div>
        <p className="eyebrow">Start your plan</p>
        <h1>Create account</h1>
        <p>Create an account with Google, Apple, or email and password.</p>
        <OAuthButtons onError={setError} />
        <div className="auth-divider"><span>or use email</span></div>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>Name<input value={name} onChange={(event) => setName(event.target.value)} required autoComplete="name" /></label>
          <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete="new-password" /></label>
          {error && <div className="auth-error">{error}</div>}
          {message && <div className="auth-success">{message}</div>}
          <button className="primary-button" disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</button>
        </form>
        <span className="auth-switch">Already a member? <Link href="/login">Sign in</Link></span>
        <span className="auth-switch">By creating an account you agree to our <Link href="/privacy">privacy policy</Link>.</span>
      </section>
    </main>
  );
}
