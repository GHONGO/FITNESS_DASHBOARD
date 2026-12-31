import * as Sentry from '@sentry/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
    // Fire-and-forget: log delivery must never hold up boot.
    import('./lib/posthog-logger')
      .then(({ logInfo }) =>
        logInfo('Server started', { runtime: 'nodejs', environment: process.env.NODE_ENV })
      )
      .catch(() => {});
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config');
  }
}

// Reports errors from pages, route handlers and server actions, to Sentry and to PostHog.
export async function onRequestError(error, request, context) {
  Sentry.captureRequestError(error, request, context);

  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  try {
    const { getPostHogServer } = await import('./lib/posthog-server');
    const posthog = getPostHogServer();
    if (!posthog) return;

    // Link the error to the browser's PostHog identity when its cookie is present.
    let distinctId;
    const token = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
    const cookieHeader = request?.headers?.cookie;
    const cookie = Array.isArray(cookieHeader) ? cookieHeader.join('; ') : cookieHeader;
    if (token && cookie) {
      const match = cookie.match(new RegExp(`ph_${token}_posthog=([^;]+)`));
      if (match) {
        distinctId = JSON.parse(decodeURIComponent(match[1])).distinct_id;
      }
    }

    await posthog.captureExceptionImmediate(error, {
      distinctId,
      properties: {
        $current_url: request?.path,
        request_method: request?.method,
        route_path: context?.routePath,
        route_type: context?.routeType,
      },
    });
  } catch {
    // Error reporting must never break the request.
  }
}
