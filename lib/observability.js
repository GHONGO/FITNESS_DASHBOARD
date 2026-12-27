import 'server-only';

import * as Sentry from '@sentry/nextjs';

export function captureServerError(error, context = {}) {
  Sentry.captureException(error, { extra: context });
  console.error(JSON.stringify({
    level: 'error',
    message: error instanceof Error ? error.message : 'Unknown error',
    ...context,
  }));
}
