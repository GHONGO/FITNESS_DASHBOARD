import { withPostHogConfig } from '@posthog/nextjs-config';
import { withSentryConfig } from '@sentry/nextjs/config';

// PostHog source maps upload only when both of these are set.
const uploadToPostHog = Boolean(
  process.env.POSTHOG_API_KEY && process.env.POSTHOG_PROJECT_ID
);

const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ];
  },
};

const sentryConfig = withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  sourcemaps: {
    // PostHog runs after Sentry and needs the same maps, so when it is
    // enabled it does the deleting instead.
    deleteSourcemapsAfterUpload: !uploadToPostHog,
  },
});

// withPostHogConfig must be the outermost wrapper.
export default uploadToPostHog
  ? withPostHogConfig(sentryConfig, {
      personalApiKey: process.env.POSTHOG_API_KEY,
      projectId: process.env.POSTHOG_PROJECT_ID,
      // The app address, not the event ingestion address.
      host: 'https://us.posthog.com',
      sourcemaps: {
        deleteAfterUpload: true,
        // A failed upload is logged and does not block a deployment.
        failOnError: false,
      },
    })
  : sentryConfig;
