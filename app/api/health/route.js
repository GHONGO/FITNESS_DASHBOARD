import { NextResponse } from 'next/server';
import { createAdminClient } from '../../../lib/supabase/admin';
import { captureServerError } from '../../../lib/observability';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Public endpoint: report only up or down. Details go to the logs and Sentry.
export async function GET() {
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('profiles').select('id').limit(1);
    if (error) throw error;

    return NextResponse.json(
      { status: 'ok', timestamp: new Date().toISOString() },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    captureServerError(error, { route: 'health' });

    return NextResponse.json(
      { status: 'degraded', timestamp: new Date().toISOString() },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
