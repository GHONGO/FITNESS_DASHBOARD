import { NextResponse } from 'next/server';
import { createAdminClient } from '../../../lib/supabase/admin';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('profiles').select('id').limit(1);
    if (error) throw error;
    return NextResponse.json({
      status: 'ok',
      database: 'connected',
      configuration: {
        supabasePublicKey: Boolean(
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        ),
        supabaseSecretKey: Boolean(
          process.env.SUPABASE_SECRET_KEY ||
          process.env.SUPABASE_SERVICE_ROLE_KEY
        ),
        resend: Boolean(process.env.RESEND_API_KEY),
        qstash: Boolean(
          process.env.QSTASH_TOKEN &&
          process.env.QSTASH_CURRENT_SIGNING_KEY &&
          process.env.QSTASH_NEXT_SIGNING_KEY
        ),
        sentry: Boolean(
          process.env.SENTRY_DSN ||
          process.env.NEXT_PUBLIC_SENTRY_DSN
        ),
        posthog: Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: 'degraded',
        database: 'unavailable',
        error:
          error && typeof error === 'object' && 'message' in error
            ? String(error.message)
            : 'Unknown database error',
      },
      { status: 503 }
    );
  }
}
