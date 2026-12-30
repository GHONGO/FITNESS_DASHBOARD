# ForgeFit architecture

## Runtime

- Next.js App Router on Node.js
- React Server Components for protected data loading
- Client Components only for interactive dashboard and authentication forms
- Server Actions for validated mutations
- Route Handlers for health checks, media upload authorization, and QStash jobs

## Supabase

Supabase provides Postgres, email/password authentication, and Object Storage.

- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is used by browser/server clients subject to RLS.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` remains supported as a legacy fallback.
- `SUPABASE_SECRET_KEY` is server-only and is used for trusted background jobs.
- `SUPABASE_SERVICE_ROLE_KEY` remains supported as a legacy fallback.
- RLS protects every application table.
- `profiles` is created automatically from `auth.users`.
- Role changes are protected by a database trigger.
- Object buckets are created by the initial migration.

## Database

The initial migration contains:

- profiles, roles, coach/client relationships
- workout sessions and exercise records
- diet plans, diet plan meals, and meal logs
- recipes and recipe ingredients/steps
- forum topics, posts, and reactions
- blog posts and media references
- media assets
- notifications
- background jobs
- audit log records (append-only enforcement pending)

Postgres full-text search vectors are included for recipes, forum posts, and blog posts. Add a dedicated search service only if query volume or ranking requirements exceed Postgres.

## Authentication

Email/password authentication is implemented through Supabase Auth.
Google and Apple OAuth buttons are implemented, but provider credentials
have not been configured in this repository/environment. They must be added
through the Supabase dashboard.

Protected routes use the Supabase SSR proxy. Server Actions re-check the authenticated user and apply RLS. The service role is never exposed to browser code.

## Security

- RLS on all application tables
- role-change database trigger
- server-side Zod validation
- Upstash Redis mutation/upload rate limits
- signed, authenticated media uploads
- MIME and file-size validation
- secure headers and HSTS
- service-role key isolation
- QStash signature verification
- audit log tables
- Sentry error capture without PII

## Media

The browser requests a signed upload URL from `/api/uploads/sign`. The server verifies the user, validates MIME/type/size, applies rate limits, creates a media record, and returns a short-lived signed URL. The browser uploads directly to Supabase Objects. Media status is changed to `ready` only after upload completion.

## Background jobs

QStash invokes `/api/jobs/weekly-summary`. The route verifies the QStash signature before doing work. The job:

1. Creates an auditable `background_jobs` record.
2. Loads users and the previous seven days of workout activity.
3. Sends weekly summaries through Resend.
4. Marks the job completed or failed.

Use `/api/jobs/schedule` as an administrator-only endpoint to create the recurring Monday schedule.
`QSTASH_URL` is optional and is not required by the current SDK implementation.
The required variables are `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, and
`QSTASH_NEXT_SIGNING_KEY`, plus `NEXT_PUBLIC_APP_URL` so QStash knows the public
job destination.

## Observability

- Sentry captures server, edge, and browser errors.
- Tracing is sampled at 10%.
- Session replay is disabled; error replay is sampled at 10%.
- PostHog captures page views and page leaves.
- `/api/health` checks Supabase connectivity.
- Structured error logs include safe context, not secrets or PII.

## Realtime

The application uses Supabase Realtime for database-backed updates. It does not
use Socket.IO. The current realtime surface includes:

- Published forum post inserts, updates, and deletes
- New user notifications

The initial migration adds `forum_posts` and `notifications` to the
`supabase_realtime` publication. RLS continues to apply to subscriptions.

The current realtime implementation is intentionally limited to forum posts
and notifications. Before expanding it, decide:

- whether chat, presence, typing, or feed updates are required
- whether Supabase Realtime or a dedicated provider is preferred
- which tables can be broadcast
- which events require authorization and delivery guarantees

The recommended next realtime implementation is private, Postgres-backed chat
with Supabase Realtime. The database remains the source of truth. Presence and
typing indicators should use ephemeral Broadcast channels.
