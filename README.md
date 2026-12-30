# ForgeFit 🏋️‍♂️

**A focused fitness workspace built to turn intention into momentum.**

ForgeFit brings training, nutrition, community, and fitness guidance together in one bold red-and-black experience. It is designed for people who want a clear daily plan instead of scattered trackers, notes, and social feeds.

## 💪 What ForgeFit helps you do

- **Plan workouts** — create sessions, choose a focus, schedule training, and mark work complete.
- **Track nutrition** — log meals and keep calories and protein visible throughout the day.
- **Stay connected** — share progress, ask questions, and follow community activity.
- **Publish fitness guidance** — create and read blog articles for training, nutrition, and recovery.
- **Keep momentum visible** — review weekly activity, readiness, and upcoming sessions at a glance.
- **Receive live updates** — new forum activity and notifications appear without refreshing the page.

## ✨ The ForgeFit experience

### A dashboard made for daily action

The dashboard puts the next workout, weekly activity, completed sessions, and nutrition logging in a single focused workspace.

### Community without the noise

Community posts and live updates stay alongside the fitness plan, so progress and support remain connected to the work.

### A publishing home for useful guidance

The public blog is built for fitness articles, with SEO-ready article pages, social cards, and structured data.

### Responsive from phone to desktop

ForgeFit adapts to compact phones, tablets, laptops, and large desktop screens. The sign-in experience remains compact on small devices, and the dashboard switches to a mobile navigation bar.

### Built for a serious product

Behind the polished interface, ForgeFit uses:

- Supabase Postgres and Row Level Security
- Supabase email/password authentication
- Google sign-in with Apple marked as Coming soon
- Supabase Object Storage for media
- Supabase Realtime for forum and notification updates
- Upstash Redis rate limiting
- QStash background jobs
- Resend email
- Sentry and PostHog observability
- SEO metadata, sitemap, robots, and OpenGraph artwork

> Google is configured in Supabase. Apple sign-in is intentionally shown as "Coming soon" until Apple provider credentials are configured.
>
> Set `NEXT_PUBLIC_APP_URL` to the public Vercel origin in Vercel. This prevents Google OAuth callbacks from returning to `localhost`.

## 🧭 Current product status

ForgeFit currently delivers:

- Public marketing landing page
- Public fitness blog and article pages
- Email/password sign-in and account creation
- Protected member dashboard
- Workout creation and completion
- Meal logging
- Forum publishing
- Blog publishing with cover media
- Live forum feed and notification updates
- Signed blog/forum image uploads
- Weekly summary job through QStash and Resend
- SEO, social sharing, and crawler discovery

The database also contains foundations for diet plans, workout exercises, recipes, coach/client relationships, moderation, notifications, and audit records. Their complete product interfaces are still future work.

## 🚀 What is next

- Configure Google and Apple OAuth providers in Supabase
- Add private chat, presence, and typing indicators
- Complete diet plan and exercise workflows
- Add recipe publishing and discovery
- Add coach/client management
- Add notification preferences and in-app notification actions
- Add moderation and administration screens
- Validate Cloudflare/OpenNext deployment

## 🔐 Trust and security

ForgeFit is designed around server-side authorization and database-level security:

- Row Level Security protects application tables
- Server Actions re-check the authenticated user
- Mutations are validated with Zod
- Uploads are signed and rate-limited
- Provider secrets remain in Supabase
- QStash jobs verify their signatures
- Sensitive service-role keys remain server-only

## 📚 Documentation

- [Developer guide](docs/DEVELOPER_GUIDE.md) — feature-to-code map and extension workflow
- [Architecture](docs/ARCHITECTURE.md) — runtime, database, security, and realtime design
- [Deployment](docs/DEPLOYMENT.md) — Vercel, Cloudflare, Supabase, and production checks
- [Google and Apple OAuth](docs/OAUTH.md) — provider setup and verification

## 🛠️ Run locally

```bash
npm install
copy env.example .env.local
npm run dev
```

Create the Supabase project, run the initial migration, enable email/password authentication, and fill in the environment variables from `env.example`.

## ✅ Quality checks

```bash
npm run build
npm audit --audit-level=high
```

The project has completed production build validation and reports no known high-severity npm vulnerabilities at the time of this README update.
