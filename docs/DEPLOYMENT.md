# Deployment

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/20261227000000_initial_schema.sql` in the Supabase SQL Editor.
   The migration is idempotent: rerunning it is safe when repairing a partial setup.
   If `/api/health` reports `degraded`, check the Vercel logs or Sentry. A
   `PGRST205` error there means the migration did not complete or the Supabase
   schema cache has not refreshed.
3. In Authentication settings, enable Email/Password.
4. Set the Site URL to the deployed domain, for example
   `https://fitnessdashboard-ruddy.vercel.app`.
5. Add redirect allow-list entries for:
   - `http://localhost:3000/**`
   - `https://fitnessdashboard-ruddy.vercel.app/**`
   - `https://*-ghongos-projects.vercel.app/**` (preview deployments)
6. Configure Google with the Supabase Auth callback URL:
   `https://<project-ref>.supabase.co/auth/v1/callback`
7. Create a Resend domain and verify its DNS records.

## Vercel

Vercel is the simplest deployment target:

1. Import the repository.
2. Set all variables from `env.example`.
3. Set `NEXT_PUBLIC_APP_URL` to the production domain.
4. Set the exact production origin only, for example:
   `https://fitnessdashboard-ruddy.vercel.app`
4. Deploy.
5. Confirm `/api/health` returns `ok`.
6. Configure the QStash destination with the production domain.

The Node.js runtime is used by the Supabase admin, Resend, and QStash routes.

## Cloudflare

Cloudflare is a proposed alternative through OpenNext, but it has not been
validated in this repository. Before deploying to Cloudflare:

1. Add the OpenNext Cloudflare adapter.
2. Configure a Cloudflare binding for Node compatibility where required.
3. Set the same environment variables in Cloudflare.
4. Run an OpenNext build and preview.
5. Confirm that Supabase, QStash signature verification, Sentry, and Resend work in the preview.

Do not choose Cloudflare until this adapter validation passes. Vercel is the
lower-risk initial deployment.

## Required production checks

- Never expose `SUPABASE_SERVICE_ROLE_KEY`, `SENTRY_AUTH_TOKEN`, `RESEND_API_KEY`, `QSTASH_TOKEN`, or Upstash tokens to browser variables.
- Use a production Resend domain rather than the onboarding sender.
- Set `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` in Vercel so the
  build can upload source maps (`withSentryConfig` in `next.config.mjs`).
- Configure PostHog privacy settings and retention.
- Set QStash current and next signing keys.
- Verify the health endpoint after deployment.
- Run database migrations before deploying application code.
- Back up Supabase and test restore procedures.
