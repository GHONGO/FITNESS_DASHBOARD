# ForgeFit

ForgeFit is a single-project Next.js fitness dashboard with Supabase Postgres, email/password authentication, Supabase Object Storage, Resend email, Upstash Redis/QStash, Sentry, and PostHog.

## Current capabilities

- Protected dashboard with overview, workouts, nutrition, community, and blog views
- Supabase email/password authentication
- Google and Apple OAuth buttons through Supabase Auth
- Server-side workout, meal, forum, and blog mutations
- Postgres RLS and role-aware database policies
- Signed media uploads to Supabase Objects
- Resend weekly-summary background job through QStash
- Upstash Redis mutation/upload rate limiting
- Sentry errors/tracing and PostHog analytics
- Health endpoint for deployment checks
- Public SEO landing page and fitness blog
- Gym-equipment hero image with red/black overlays
- On-scroll reveal transitions and interactive link hover effects
- OpenGraph banner, Twitter cards, sitemap, robots, manifest, and structured data
- Responsive red/black interface
- Supabase Realtime forum feed and notifications

## Project phases

### Phase 1: Production foundation

Complete:

- Supabase Auth with email/password
- Postgres schema and RLS
- protected server routes and Server Actions
- input validation and rate limiting
- secure headers and secret isolation

### Phase 2: Core fitness workflows

Complete:

- user-owned workout sessions
- workout completion tracking
- meal logging
- profile and coach/client relationships
- diet plans and exercise records in the schema

### Phase 3: Community and media

Complete:

- forum posts and reactions
- published blog posts
- media asset records
- signed Supabase Object uploads
- moderation-aware RLS

### Phase 4: Advanced operations

Complete:

- QStash scheduled weekly summaries
- Resend email delivery
- Sentry server/browser/edge observability
- PostHog product analytics
- health endpoint
- deployment documentation

Realtime is intentionally not enabled yet. See [Architecture](docs/ARCHITECTURE.md) for the decision points.

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
copy env.example .env.local
```

3. Create a Supabase project and run:

```text
supabase/migrations/20261227000000_initial_schema.sql
```

in the Supabase SQL Editor.

4. Enable Email/Password authentication in Supabase.

5. Start the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment

Use `env.example` as the complete variable reference.

Never expose server-only variables through `NEXT_PUBLIC_*`:

- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `QSTASH_TOKEN`
- `QSTASH_CURRENT_SIGNING_KEY`
- `QSTASH_NEXT_SIGNING_KEY`
- `UPSTASH_REDIS_REST_TOKEN`
- `SENTRY_AUTH_TOKEN`

## Main paths

- `app/dashboard/page.jsx` - protected server data loading
- `app/page.jsx` - public SEO landing page
- `components/ScrollReveal.jsx` - accessible on-scroll reveal motion
- `app/blog/page.jsx` - public fitness blog index
- `app/blog/[slug]/page.jsx` - public article and Article structured data
- `app/opengraph-image.jsx` - generated 1200×630 social banner
- `app/sitemap.js` / `app/robots.js` - crawler discovery and indexing rules
- `components/FitnessDashboard.jsx` - interactive dashboard
- `components/OAuthButtons.jsx` - Google and Apple sign-in
- `app/actions.js` - validated server mutations
- `app/api/uploads/sign/route.js` - signed media upload authorization
- `app/api/jobs/weekly-summary/route.js` - verified QStash job
- `supabase/migrations/20261227000000_initial_schema.sql` - database and RLS
- `docs/ARCHITECTURE.md` - system design and security
- `docs/DEVELOPER_GUIDE.md` - feature and code-location guide
- `docs/OAUTH.md` - Google and Apple provider setup
- `docs/DEPLOYMENT.md` - Vercel/Cloudflare setup

## Validation

```bash
npm run build
```

The production build is the minimum validation. Before production:

- run the migration in a staging Supabase project
- test email/password signup and confirmation
- test signed media uploads
- test QStash signature verification
- verify Sentry and PostHog events
- verify `/api/health`
- verify `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, and `/opengraph-image`
