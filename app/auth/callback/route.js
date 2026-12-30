import { NextResponse } from 'next/server';
import { createClient } from '../../../lib/supabase/server';
import { getSafeNextPath } from '../../../lib/auth';
import { getServerAppOrigin } from '../../../lib/app-url';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const appOrigin = getServerAppOrigin(request);
  const code = searchParams.get('code');
  const oauthError = searchParams.get('error');
  const oauthErrorDescription = searchParams.get('error_description');
  const next = getSafeNextPath(searchParams.get('next'));

  if (oauthError) {
    const message = oauthErrorDescription || oauthError;
    const loginUrl = new URL('/login', appOrigin);
    loginUrl.searchParams.set('error', 'oauth_failed');
    loginUrl.searchParams.set('description', message.slice(0, 500));
    return NextResponse.redirect(loginUrl);
  }

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session) {
      return NextResponse.redirect(`${appOrigin}${next}`);
    }

    const loginUrl = new URL('/login', appOrigin);
    loginUrl.searchParams.set('error', 'auth_callback_failed');
    loginUrl.searchParams.set('description', (error?.message || 'Could not exchange authorization code').slice(0, 500));
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(
    new URL('/login?error=auth_callback_failed', appOrigin)
  );
}
