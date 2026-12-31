import { PostHog } from 'posthog-node';

let posthogServer = null;

// Returns the shared server-side PostHog client, or null when no token is configured.
export function getPostHogServer() {
  const token = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  if (!token) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        'NEXT_PUBLIC_POSTHOG_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_KEY is configured'
      );
    }
    return null;
  }

  posthogServer ??= new PostHog(token, {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || undefined,
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2000,
    fetchRetryCount: 0,
    // Uncaught exceptions and unhandled promise rejections, on the Node.js runtime only
    enableExceptionAutocapture: process.env.NEXT_RUNTIME === 'nodejs',
  });
  return posthogServer;
}

// Captures one event for an identified user and waits briefly for the send.
// Analytics must never fail the caller's own work, so every error is swallowed.
export async function captureServerEvent(distinctId, event, properties) {
  try {
    const posthog = getPostHogServer();
    if (!posthog || !distinctId) return;
    posthog.capture({ distinctId, event, properties });
    await posthog.flush().catch(() => {});
  } catch {
    // ignore
  }
}
