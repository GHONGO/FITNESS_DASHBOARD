import './sentry.client.config';
import posthog from 'posthog-js';

// Leave a missing token unset and the client uninitialized rather than passing an empty or placeholder key.
const token = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();

if (token) {
  posthog.init(token, {
    ...(host ? { api_host: host } : {}),
    ui_host: host?.includes('eu.') ? 'https://eu.posthog.com' : 'https://us.posthog.com',
    defaults: '2026-01-30',
    capture_pageleave: true,
    capture_exceptions: true,
    // Keep names, meals and other on-screen text out of analytics.
    mask_all_text: true,
    mask_all_element_attributes: true,
    disable_session_recording: true,
    debug: process.env.NODE_ENV === 'development',
  });
} else if (process.env.NODE_ENV === 'development') {
  console.error(
    'NEXT_PUBLIC_POSTHOG_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_KEY is configured'
  );
}
