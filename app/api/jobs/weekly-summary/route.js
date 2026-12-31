import { Receiver } from '@upstash/qstash';
import { NextResponse } from 'next/server';
import { createAdminClient } from '../../../../lib/supabase/admin';
import { sendWeeklySummaries } from '../../../../lib/email';
import { getUnsubscribeUrl } from '../../../../lib/unsubscribe';
import { captureServerError } from '../../../../lib/observability';

export const runtime = 'nodejs';
export const maxDuration = 60;

const USERS_PER_PAGE = 100; // also Resend's batch limit
const ROWS_PER_PAGE = 1000; // Supabase's default row limit

async function countWorkouts(supabase, userIds, since, until) {
  const counts = new Map();
  for (let from = 0; ; from += ROWS_PER_PAGE) {
    const { data, error } = await supabase
      .from('workout_sessions')
      .select('user_id, completed_at')
      .in('user_id', userIds)
      .gte('created_at', since)
      .lt('created_at', until)
      .order('id')
      .range(from, from + ROWS_PER_PAGE - 1);
    if (error) throw error;

    data.forEach((workout) => {
      const current = counts.get(workout.user_id) || { planned: 0, completed: 0 };
      current.planned += 1;
      if (workout.completed_at) current.completed += 1;
      counts.set(workout.user_id, current);
    });
    if (data.length < ROWS_PER_PAGE) return counts;
  }
}

async function sendToEveryone(supabase) {
  // Fixed to midnight UTC so a same-day retry builds the same emails.
  const until = new Date();
  until.setUTCHours(0, 0, 0, 0);
  const since = new Date(until);
  since.setUTCDate(since.getUTCDate() - 7);
  const runDate = until.toISOString().slice(0, 10);

  let sent = 0;
  let failed = 0;

  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: USERS_PER_PAGE });
    if (error) throw error;

    const users = data.users.filter(
      (user) => user.email && user.email_confirmed_at && !user.app_metadata?.weekly_email_opt_out
    );

    if (users.length > 0) {
      const ids = users.map((user) => user.id);
      const [profilesResult, counts] = await Promise.all([
        supabase.from('profiles').select('id, display_name').in('id', ids),
        countWorkouts(supabase, ids, since.toISOString(), until.toISOString()),
      ]);
      if (profilesResult.error) throw profilesResult.error;
      const names = new Map(profilesResult.data.map((p) => [p.id, p.display_name]));

      const recipients = users.map((user) => ({
        to: user.email,
        name: names.get(user.id) || 'ForgeFit member',
        workoutCount: counts.get(user.id)?.planned || 0,
        completedCount: counts.get(user.id)?.completed || 0,
        unsubscribeUrl: getUnsubscribeUrl(user.id),
      }));

      // The key stops a retry from sending the same batch twice.
      try {
        const result = await sendWeeklySummaries(recipients, `weekly/${runDate}/${ids[0]}`);
        sent += result.sent;
        failed += result.failed;
      } catch (batchError) {
        captureServerError(batchError, { job: 'weekly-summary', page });
        failed += recipients.length;
      }
    }

    if (data.users.length < USERS_PER_PAGE) return { sent, failed };
  }
}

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
    const { sent, failed } = await sendToEveryone(supabase);

    await supabase
      .from('background_jobs')
      .update({
        status: failed ? 'failed' : 'completed',
        error: failed ? `${failed} emails failed` : null,
        completed_at: new Date().toISOString(),
        payload: { source: 'weekly-summary-schedule', sent, failed },
      })
      .eq('id', jobResult.data.id);

    // A 500 makes QStash retry; accepted batches are not sent again.
    return NextResponse.json({ sent, failed }, { status: failed ? 500 : 200 });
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
