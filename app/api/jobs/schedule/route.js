import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server';
import { scheduleWeeklySummary } from '../../../../lib/jobs';

export const runtime = 'nodejs';

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  const result = await scheduleWeeklySummary();
  return NextResponse.json({ schedule: result });
}
