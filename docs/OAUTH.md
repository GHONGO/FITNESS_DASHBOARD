# Google and Apple OAuth setup

ForgeFit uses Supabase Auth for Google and Apple sign-in. The application code
is ready, but provider credentials must be entered in the Supabase dashboard.
Never place provider secrets in the Next.js application or in `NEXT_PUBLIC_*`
environment variables.

## Supabase callback URL

For every provider, use:

```text
https://<project-ref>.supabase.co/auth/v1/callback
```

The application callback route is:

```text
https://<your-domain>/auth/callback
```

In Supabase, under Authentication → URL Configuration → Redirect URLs, add
these entries. Keep the `/**`, because the app adds `?next=` to the callback.

```text
https://<your-domain>/**
https://*-<your-vercel-team-slug>.vercel.app/**
http://localhost:3000/**
```

## Google

1. Create or select a Google Cloud project.
2. Configure OAuth consent screen information.
3. Create a Web application OAuth client.
4. Add the Supabase callback URL as an authorized redirect URI.
5. In Supabase:
   - Open Authentication → Providers.
   - Enable Google.
   - Enter the Google Client ID.
   - Enter the Google Client Secret.
   - Save.

The app requests `openid`, `email`, and `profile` scopes.

## Apple

1. In Apple Developer, create or select an App ID.
2. Enable Sign in with Apple.
3. Create a Services ID for web sign-in.
4. Configure the Services ID return URL with the Supabase callback URL.
5. Create a Sign in with Apple private key.
6. Record:
   - Team ID
   - Services ID / Client ID
   - Key ID
   - Private key contents
7. In Supabase:
   - Open Authentication → Providers.
   - Enable Apple.
   - Enter the Services ID as the Client ID.
   - Enter the Team ID, Key ID, and private key.
   - Save.

The app requests `name` and `email` scopes.

## Verification

For each provider:

1. Open `/login`.
2. Select the provider button.
3. Complete provider consent.
4. Confirm redirect to `/auth/callback`.
5. Confirm redirect to `/dashboard`.
6. Confirm the user has a matching `profiles` row.
7. Sign out and repeat sign-in.
8. Test account linking where email/password and OAuth share an email.

## Production redirect settings

Set `NEXT_PUBLIC_APP_URL=https://fitnessdashboard-ruddy.vercel.app` in
Vercel production environment variables.

In Supabase Authentication settings:

1. Set the Site URL to `https://fitnessdashboard-ruddy.vercel.app`.
2. Add `http://localhost:3000/**` for local development.
3. Add `https://fitnessdashboard-ruddy.vercel.app/**` for production.
   Add `https://*-ghongos-projects.vercel.app/**` for preview deployments.
4. In Google Cloud, retain the Supabase callback URL as the authorized redirect
   URI. The Google Cloud redirect URI is the Supabase callback, not the Vercel app URL.

Do not set `NEXT_PUBLIC_APP_URL` to `localhost` in Vercel. Set it to the exact
public Vercel origin. Sign-in returns to the site it started on, so every domain
that people sign in from must be allow-listed in Supabase.

## Security

- Provider secrets remain in Supabase.
- The app uses only the public Supabase publishable key. Legacy anon keys remain supported as a fallback.
- OAuth callbacks exchange a code on the server.
- The callback validates `next` as a local path.
- Provider credentials are never committed to Git.
- Use separate provider credentials for staging and production.
- Apple sign-in is currently disabled in the UI and labeled "Coming soon".
