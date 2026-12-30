# ForgeFit developer guide

This guide explains how the application works, which feature lives where in the code, and how to extend it safely.

## 1. Project overview

ForgeFit is a single Next.js application with:

- Next.js App Router
- React Server Components and Client Components
- Supabase Auth for email/password authentication
- Google and Apple OAuth-ready sign-in through Supabase Auth
- Supabase Postgres for application data
- Row Level Security (RLS) for database authorization
- Supabase Object Storage for media
- Upstash Redis for rate limiting
- Upstash QStash for background jobs
- Resend for email
- Sentry for errors and tracing
- PostHog for product analytics

The application is intentionally one repository and one Next.js deployment. The database and external services are managed separately.

## 2. Repository map

| Path | Purpose |
| --- | --- |
| `app/` | Next.js routes, layouts, Server Actions, and API route handlers |
| `app/page.jsx` | Public SEO landing page |
| `app/blog/page.jsx` | Public published-blog index |
| `app/blog/[slug]/page.jsx` | Public article page and Article JSON-LD |
| `app/opengraph-image.jsx` | Generated 1200×630 OpenGraph/Twitter banner |
| `app/robots.js` | Search crawler rules and sitemap URL |
| `app/sitemap.js` | Static routes plus published blog articles |
| `app/manifest.js` | PWA-style web manifest |
| `app/dashboard/page.jsx` | Protected server page that loads dashboard data |
| `app/login/page.jsx` | Email/password sign-in UI |
| `components/OAuthButtons.jsx` | Google and Apple Supabase OAuth buttons |
| `app/signup/page.jsx` | Email/password registration UI |
| `app/auth/callback/route.js` | Exchanges an email confirmation code for a session |
| `app/auth/sign-out/route.js` | Signs out and redirects to login |
| `app/actions.js` | Authenticated, validated database mutations |
| `app/api/health/route.js` | Database connectivity health check |
| `app/api/uploads/sign/route.js` | Authenticated signed media upload authorization |
| `app/api/jobs/weekly-summary/route.js` | Verified QStash weekly-summary job |
| `app/api/jobs/schedule/route.js` | Administrator-only recurring schedule setup |
| `components/FitnessDashboard.jsx` | Interactive dashboard UI and client-side state |
| `components/ScrollReveal.jsx` | Accessible on-scroll reveal motion |
| `lib/supabase/client.js` | Browser Supabase client using publishable key |
| `lib/supabase/server.js` | Cookie-aware server Supabase client using publishable key |
| `lib/supabase/admin.js` | Server-only secret-key client |
| `lib/validation.js` | Zod schemas for all mutation inputs |
| `lib/seo.js` | Canonical site URL and shared SEO metadata |
| `lib/auth.js` | Safe local redirect-path validation |
| `lib/blog.js` | Cached public blog queries |
| `lib/rate-limit.js` | Upstash Redis rate limiting |
| `lib/jobs.js` | QStash publishing and scheduling |
| `lib/email.js` | Resend email delivery |
| `lib/observability.js` | Safe server error logging and Sentry capture |
| `proxy.js` | Supabase session refresh and protected-route redirect |
| `instrumentation.js` | Server and edge Sentry registration |
| `instrumentation-client.js` | Browser Sentry registration |
| `sentry.*.config.js` | Sentry environment configuration |
| `supabase/migrations/` | Postgres schema, functions, triggers, RLS, and storage policies |
| `docs/ARCHITECTURE.md` | System design and infrastructure decisions |
| `docs/DEPLOYMENT.md` | Vercel/Cloudflare deployment instructions |
| `docs/OAUTH.md` | Google and Apple provider setup |
| `env.example` | Complete environment variable reference |

## 3. Runtime architecture

### Public SEO surface

The root route is a public landing page. It contains a descriptive H1, feature
content, links to the blog and account flows, and public metadata.

The landing hero uses a Next.js optimized Unsplash gym-equipment image with a
red/black readiness overlay. The feature and CTA sections use
`components/ScrollReveal.jsx` for IntersectionObserver transitions. Reduced
motion preferences are respected.

The public blog routes load only `published` blog rows. Article pages add
`Article` JSON-LD, canonical URLs, OpenGraph article metadata, and Twitter cards.

The root layout adds:

- metadata base and canonical URL
- OpenGraph and Twitter metadata
- WebSite and SoftwareApplication JSON-LD
- robots rules
- manifest and icon references

`app/opengraph-image.jsx` generates the 1200×630 social banner.
`app/robots.js` and `app/sitemap.js` expose crawler discovery routes.
The dashboard, login, signup, and authentication routes are marked noindex.

### Server-rendered data

`app/dashboard/page.jsx` is a Server Component. It:

1. Creates a cookie-aware Supabase client.
2. Reads the authenticated user.
3. Redirects unauthenticated users to `/login`.
4. Loads the profile, workouts, meals, forum posts, blog posts, and notifications.
5. Passes the data to `components/FitnessDashboard.jsx`.

The server page does not trust browser state for authorization. Supabase Auth and RLS remain the source of truth.

### Interactive dashboard

`components/FitnessDashboard.jsx` is a Client Component. It owns navigation and temporary UI state. It receives database records from the server and calls Server Actions for mutations.

The component currently has five views:

- Overview
- Workouts
- Nutrition
- Community
- Blog

### Server Actions

`app/actions.js` contains mutations:

- `createWorkout`
- `toggleWorkout`
- `createMeal`
- `createForumPost`
- `createBlogPost`
- `markMediaReady`

Every action:

1. Re-validates the current Supabase user.
2. Applies an Upstash Redis mutation limit.
3. Parses input through Zod.
4. Writes through the cookie-aware Supabase client.
5. Revalidates `/dashboard`.

The database RLS policies are the final authorization boundary.

## 4. Authentication

Authentication is currently email/password through Supabase Auth.

### Sign-up

`app/signup/page.jsx` calls `supabase.auth.signUp`.

- The display name is sent in `raw_user_meta_data`.
- Supabase sends a confirmation email.
- The confirmation callback is `/auth/callback`.
- The database trigger `handle_new_user()` creates a matching `profiles` row.

### Sign-in

`app/login/page.jsx` calls `supabase.auth.signInWithPassword`.

After successful sign-in, the browser routes to `/dashboard` and refreshes server data.

### Google and Apple

`components/OAuthButtons.jsx` calls `supabase.auth.signInWithOAuth`.

- Google requests `openid`, `email`, and `profile`.
- Apple requests `name` and `email`.
- The callback is `/auth/callback`.
- `lib/auth.js` prevents open redirects.
- Provider credentials remain in the Supabase dashboard.

See `docs/OAUTH.md` for provider setup.

### Session handling

`lib/supabase/client.js` creates a browser client.

`lib/supabase/server.js` creates a server client that reads and writes cookies.

`proxy.js` refreshes Supabase sessions and redirects protected routes:

- `/dashboard/*`
- `/api/uploads/*`

Unauthenticated requests receive a redirect to `/login` with a `next` parameter.

### OAuth configuration status

Google and Apple buttons are implemented, but provider credentials are not
configured in this repository or environment. The application flow is ready;
the provider secrets and callback settings must be added in Supabase.
No database schema rewrite is required.

## 5. Database model

The initial migration is:

`supabase/migrations/20261227000000_initial_schema.sql`

Run it once in a Supabase project before deploying application code.
It is also safe to rerun after a partial setup failure.

### Identity and roles

`profiles`

- One row per `auth.users` row
- Display name, avatar, role, goals, equipment, availability, and budget
- Roles: `member`, `coach`, `moderator`, `admin`

`coach_clients`

- Coach/client relationship
- Status: `pending`, `active`, `ended`
- Used by RLS to grant active coaches read access to client data

Role changes are protected by `protect_profile_role()`. Only an admin or service role can change a role.

### Fitness workflows

`workout_sessions`

- User-owned workout
- Title, category, duration, scheduled date, completion timestamp, notes

`workout_exercises`

- Ordered exercises belonging to a workout
- Sets, reps, weight, duration, and rest

`diet_plans`

- User-owned nutrition plan
- Daily calorie target and weekly budget

`diet_plan_meals`

- Meals belonging to a diet plan
- Day, meal type, calories, protein, and ingredients

`meal_logs`

- Individual user meal entries
- Calories, protein, carbs, fat, ingredients, and log time

### Community

`forum_topics`

- Community topic categories

`forum_posts`

- Authored forum posts
- Optional topic and media asset
- Published/draft/archived/removed status
- Full-text search vector

`forum_post_reactions`

- User reaction records
- `like`, `helpful`, or `fire`
- The trigger `update_forum_like_count()` maintains `like_count`

### Blog

`blog_posts`

- Author, title, slug, excerpt, body, status, publication date, and cover media
- Full-text search vector

The current dashboard publishes a blog post immediately. The status field also supports drafts and future editorial workflows.

### Recipes

`recipes`

- Recipe author, title, slug, description, preparation time, servings, status, and cover

`recipe_ingredients`

- Ordered recipe ingredients

`recipe_steps`

- Ordered recipe instructions

### Media

`media_assets`

- Owner, storage bucket, object path, MIME type, size, and status
- Status: `uploading`, `ready`, `failed`

The database stores metadata. Supabase Objects stores the binary file.

### Operations

`notifications`

- User notifications and read timestamps

`background_jobs`

- Job type, payload, status, attempt count, timestamps, and error

`audit_logs`

- Actor, action, entity type/id, metadata, IP address, and user agent

The audit table currently stores audit records, but append-only enforcement
is not yet implemented. Add database policies or triggers before allowing
administrative deletion.

## 6. Row Level Security

RLS is enabled for every application table.

Important policy patterns:

- Users read/write only their own workout, meal, and diet records.
- Active coaches can read assigned client records.
- Admins have administrative access.
- Public blog, recipe, and forum reads are limited to `published`.
- Authors can edit their own blog/forum content.
- Moderators/admins can moderate content.
- Media asset metadata belongs to the owner.
- Storage objects are restricted to a folder matching the authenticated user ID.

The helper functions are:

- `is_admin()`
- `is_moderator_or_admin()`
- `is_coach_for(client)`

Never bypass RLS in browser code. Use the service role only in server-only background routes.

## 7. Media uploads

Media upload flow:

1. The browser selects an image.
2. `components/FitnessDashboard.jsx` calls `/api/uploads/sign`.
3. `app/api/uploads/sign/route.js`:
   - validates authentication
   - applies an Upstash Redis upload limit
   - validates bucket, filename, MIME type, and size
   - creates a signed upload URL
   - creates a `media_assets` row with status `uploading`
4. The browser uploads directly to Supabase Objects using the signed URL.
5. `markMediaReady()` changes the media row to `ready`.
6. The blog/forum record references the media asset ID.

Supported buckets:

- `avatars`
- `blog-media`
- `forum-media`

The initial migration sets maximum sizes and MIME allowlists in Supabase Storage.

## 7A. Realtime updates

`components/FitnessDashboard.jsx` creates a Supabase Realtime channel.

It subscribes to:

- `forum_posts` changes for live community feed updates
- `notifications` inserts filtered by the authenticated profile ID

Realtime events update client state, but database writes remain authoritative.
RLS applies to the subscription. The initial migration publishes both tables
through `supabase_realtime`.

The app does not use Socket.IO. Socket.IO would require persistent server
connections and additional infrastructure that is unsuitable for serverless
Next.js deployment.

## 8. Background jobs

The current job is a weekly summary.

### Scheduling

`lib/jobs.js` provides:

- `enqueueWeeklySummary()`
- `scheduleWeeklySummary()`

`app/api/jobs/schedule/route.js` verifies administrator access and creates a Monday schedule through QStash.

### Execution

`app/api/jobs/weekly-summary/route.js`:

1. Reads the raw request body.
2. Verifies the QStash signature.
3. Creates a `background_jobs` record.
4. Loads profiles and last-seven-days workout activity.
5. Sends a Resend email to each user.
6. Marks the job completed or failed.

The route uses `createAdminClient()` because it runs outside a user session.

### Resend

`lib/email.js` creates the Resend client and renders the weekly summary. Names are HTML escaped before insertion.

Use a verified sending domain in production. The onboarding sender is suitable only for development.

## 9. Observability

### Sentry

Sentry configuration exists for:

- Server runtime
- Edge runtime
- Browser runtime

`lib/observability.js` captures server exceptions and emits structured JSON logs. It does not include secrets or PII.

Tracing is sampled at 10%. Browser session replay is disabled. Error replay is sampled at 10%.

### PostHog

`app/providers.jsx` initializes PostHog in the browser.

It captures:

- Page views
- Page leaves

Before production, configure privacy, retention, and consent requirements.

### Health check

`app/api/health/route.js` checks Supabase connectivity.

- `200` with `status: ok` when connected
- `503` with `status: degraded` when unavailable

Use this endpoint for deployment readiness checks.

## 10. Security controls

The application includes:

- Supabase Auth sessions
- RLS on all application tables
- server-side Zod validation
- role-change database trigger
- authenticated Server Actions
- service-role key isolation
- Upstash mutation/upload rate limits
- signed uploads
- MIME and size allowlists
- QStash signature verification
- security headers
- HSTS
- HTML escaping in email content
- Sentry PII disabled

Additional production requirements:

- Rotate keys if any credential is exposed.
- Use separate Supabase projects for development/staging/production.
- Configure Supabase Auth redirect URLs for each environment.
- Add CAPTCHA or additional abuse controls if public sign-up is attacked.
- Add CSRF protections if cookie-based mutations are exposed to third-party origins.
- Review RLS policies with Supabase's policy test tooling.
- Add backup and restore testing.

## 11. Adding a feature

Use this sequence:

1. Define the database table and constraints in a new migration.
2. Enable RLS and add explicit policies.
3. Add Zod validation in `lib/validation.js`.
4. Add an authenticated Server Action in `app/actions.js`.
5. Update `app/dashboard/page.jsx` to load the required data.
6. Update `components/FitnessDashboard.jsx` to display and mutate the data.
7. Add tests or focused verification.
8. Update `README.md`, `docs/ARCHITECTURE.md`, and this guide.

Do not add a browser Supabase service-role key. Do not rely on UI checks instead of RLS.

## 12. Realtime expansion

The current realtime surface is forum feed updates and user notifications.
It uses Supabase Realtime and does not use Socket.IO.

Before expanding it to chat, presence, or typing indicators, decide:

- Is the feature chat, presence, typing, feed updates, or notifications?
- Is Supabase Realtime sufficient, or is a dedicated provider needed?
- Which tables are broadcast?
- Which events require delivery guarantees?
- How are reconnects, ordering, and duplicate events handled?
- Which RLS policies apply to subscriptions?

The recommended next implementation is private, Postgres-backed chat with
Supabase Realtime. The database should remain the source of truth. Presence
and typing indicators should use ephemeral Broadcast channels.

## 13. Deployment

### Vercel

Vercel is the recommended initial target:

1. Import the repository.
2. Set variables from `env.example`.
3. Set `NEXT_PUBLIC_APP_URL`.
4. Run the Supabase migration.
5. Deploy.
6. Verify `/api/health`.
7. Configure the QStash schedule.

### Cloudflare

Cloudflare requires OpenNext validation:

1. Add the OpenNext Cloudflare adapter.
2. Validate Node compatibility.
3. Configure environment variables.
4. Preview Supabase, QStash, Resend, Sentry, and Object Storage behavior.

Use Vercel until Cloudflare compatibility is proven.

## 14. Local validation

```bash
npm install
npm run build
npm audit --audit-level=high
```

Before production:

- Run the migration in staging.
- Test sign-up confirmation and sign-in.
- Test protected-route redirects.
- Test workout and meal writes.
- Test forum/blog publishing.
- Test signed uploads.
- Test QStash signature verification.
- Test Resend delivery.
- Verify Sentry and PostHog events.
- Verify `/api/health`.

## 15. Troubleshooting

### Redirect loop

Check:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Supabase Auth redirect URLs
- `/auth/callback`
- Browser cookies

### RLS permission errors

Check:

- authenticated user ID
- table policy
- profile role
- coach/client relationship status
- whether the service role is required

### Signed upload failure

Check:

- bucket names
- allowed MIME types
- file size
- object path folder matching the user ID
- `SUPABASE_SERVICE_ROLE_KEY` is not used in the browser

### QStash verification failure

Check:

- `QSTASH_CURRENT_SIGNING_KEY`
- `QSTASH_NEXT_SIGNING_KEY`
- exact destination URL
- raw request body
- `NEXT_PUBLIC_APP_URL`

### Health endpoint returns 503

Check:

- Supabase URL
- service-role key
- network access
- database migration state
