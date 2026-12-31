'use client';

import * as Sentry from '@sentry/nextjs';
import posthog from 'posthog-js';
import NextError from 'next/error';
import { useEffect } from 'react';

// Catches errors in the root layout and first render, which no route-level error boundary can see.
export default function GlobalError({ error }) {
  useEffect(() => {
    Sentry.captureException(error);
    posthog.captureException(error);
  }, [error]);

  return (
    // global-error must include html and body tags
    <html>
      <body>
        <NextError statusCode={0} />
      </body>
    </html>
  );
}
