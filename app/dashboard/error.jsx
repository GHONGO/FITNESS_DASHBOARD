'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import { buttonStyle, pageStyle } from '../../lib/ui';

export default function DashboardError({ error, reset }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main style={pageStyle}>
      <h1>We could not load this page</h1>
      <p>Your data is safe. Check your connection and try again.</p>
      <button style={buttonStyle} onClick={() => reset()}>Try again</button>
    </main>
  );
}
