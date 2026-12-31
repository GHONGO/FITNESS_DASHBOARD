'use client';

import { useState } from 'react';
import posthog from 'posthog-js';
import { createClient } from '../lib/supabase/client';
import { getSafeNextPath } from '../lib/auth';
import { getAppOrigin } from '../lib/app-url';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285f4" d="M21.6 12.2c0-.7-.1-1.5-.2-2.2H12v4.3h5.4a4.7 4.7 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.4 2.9-7.7Z"/>
      <path fill="#34a853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.6c-.9.6-2.1 1-3.4 1a5.9 5.9 0 0 1-5.5-4.1H3.1v2.7A10 10 0 0 0 12 22Z"/>
      <path fill="#fbbc05" d="M6.5 14a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9.2L6.5 14Z"/>
      <path fill="#ea4335" d="M12 6a5.4 5.4 0 0 1 3.8 1.5l2.9-2.9A9.7 9.7 0 0 0 12 2a10 10 0 0 0-8.9 5.5l3.4 2.7A5.9 5.9 0 0 1 12 6Z"/>
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M16.7 12.7c0-2.7 2.2-4 2.3-4.1a5 5 0 0 0-4-2.2c-1.7-.2-3.3 1-4.2 1-.9 0-2.3-1-3.8-1-2 0-3.8 1.1-4.8 2.9-2 3.5-.5 8.7 1.4 11.5 1 1.4 2.1 3 3.6 2.9 1.4-.1 2-1 3.7-1 1.7 0 2.2 1 3.7 1 1.5 0 2.5-1.4 3.5-2.8a12.3 12.3 0 0 0 1.6-3.3 4.7 4.7 0 0 1-3-4.9ZM14.1 4.8A4.7 4.7 0 0 0 15.2 1a4.8 4.8 0 0 0-3.2 1.7 4.5 4.5 0 0 0-1.1 3.6 4 4 0 0 0 3.2-1.5Z"/>
    </svg>
  );
}

export default function OAuthButtons({ onError }) {
  const [loadingProvider, setLoadingProvider] = useState(null);

  async function signIn(provider) {
    setLoadingProvider(provider);
    onError?.('');
    posthog.capture('oauth_sign_in_started', { provider });

    try {
      const supabase = createClient();
      const requestedNext = new URLSearchParams(window.location.search).get('next');
      const next = getSafeNextPath(requestedNext);
      const appOrigin = getAppOrigin();
      if (!appOrigin) throw new Error('Application URL is not configured');
      const redirectTo = `${appOrigin}/auth/callback?next=${encodeURIComponent(next)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          scopes: provider === 'apple' ? 'name email' : 'openid email profile',
        },
      });

      if (error) throw error;
    } catch (error) {
      setLoadingProvider(null);
      onError?.(error instanceof Error ? error.message : 'OAuth sign-in failed');
    }
  }

  return (
    <div className="oauth-buttons">
      <button
        type="button"
        className="oauth-button"
        onClick={() => signIn('google')}
        disabled={Boolean(loadingProvider)}
      >
        <GoogleIcon />
        {loadingProvider === 'google' ? 'Connecting...' : 'Continue with Google'}
      </button>
      <button
        type="button"
        className="oauth-button oauth-button--disabled"
        disabled
        aria-label="Continue with Apple, coming soon"
        title="Apple sign-in is coming soon"
      >
        <AppleIcon />
        <span>Continue with Apple</span>
        <span className="oauth-coming-soon">Coming soon</span>
      </button>
    </div>
  );
}
