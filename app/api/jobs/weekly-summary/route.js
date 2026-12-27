import { Receiver } from '@upstash/qstash';
import { NextResponse } from 'next/server';
import { createAdminClient } from '../../../../lib/supabase/admin';
import { sendWeeklySummary } from '../../../../lib/email';
import { captureServerError } from '../../../../lib/observability';

export const runtime = 'nodejs';

export async function POST(request) {
  const body = await request.text();
  const receiver = new Receiver({
    currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
    nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY,
  });

  try {
    await receiver.verify({
      body,
      signature: request.headers.get('upstash-signature'),
      upstashRegion: request.headers.get('upstash-region'),
      url: `${process.env.NEXT_PUBLIC_APP_URL}/api/jobs/weekly-summary`,
    });
  } catch (error) {
    captureServerError(error, { job: 'weekly-summary', reason: 'invalid-signature' });
    return NextResponse.json({ error: 'Invalid QStash signature' }, { status: 401 });
  }

  const supabase = createAdminClient();
  const jobResult = await supabase
    .from('background_jobs')
    .insert({
      job_type: 'weekly-summary',
      payload: JSON.parse(body || '{}'),
      status: 'running',
      attempts: 1,
      started_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (jobResult.error) {
    captureServerError(jobResult.error, { job: 'weekly-summary', reason: 'job-record' });
    return NextResponse.json({ error: 'Could not create job record' }, { status: 500 });
  }

  try {
    const since = new Date();
    since.setDate(since.getDate() - 7);
    const [profilesResult, workoutsResult, usersResult] = await Promise.all([
      supabase.from('profiles').select('id, display_name'),
      supabase
        .from('workout_sessions')
        .select('user_id, completed_at')
        .gte('created_at', since.toISOString()),
      supabase.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);

    if (profilesResult.error) throw profilesResult.error;
    if (workoutsResult.error) throw workoutsResult.error;
    if (usersResult.error) throw usersResult.error;

    const counts = new Map();
    workoutsResult.data.forEach((workout) => {
      const current = counts.get(workout.user_id) || { planned: 0, completed: 0 };
      current.planned += 1;
      if (workout.completed_at) current.completed += 1;
      counts.set(workout.user_id, current);
    });

    const profiles = new Map(profilesResult.data.map((profile) => [profile.id, profile]));
    let sent = 0;
    for (const authUser of usersResult.data.users) {
      if (!authUser.email) continue;
      const profile = profiles.get(authUser.id);
      const count = counts.get(authUser.id) || { planned: 0, completed: 0 };
      await sendWeeklySummary({
        to: authUser.email,
        name: profile?.display_name || 'ForgeFit member',
        workoutCount: count.planned,
        completedCount: count.completed,
      });
      sent += 1;
    }

    await supabase
      .from('background_jobs')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        payload: { source: 'weekly-summary-schedule', sent },
      })
      .eq('id', jobResult.data.id);

    return NextResponse.json({ sent });
  } catch (error) {
    captureServerError(error, { job: 'weekly-summary', jobId: jobResult.data.id });
    await supabase
      .from('background_jobs')
      .update({
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      })
      .eq('id', jobResult.data.id);
    return NextResponse.json({ error: 'Weekly summary failed' }, { status: 500 });
  }
}
