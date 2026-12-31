import 'server-only';

import { Client } from '@upstash/qstash';

export function getQStashClient() {
  if (!process.env.QSTASH_TOKEN) {
    throw new Error('QSTASH_TOKEN is not configured');
  }
  return new Client({ token: process.env.QSTASH_TOKEN });
}

export async function enqueueWeeklySummary() {
  const client = getQStashClient();
  const destination = `${process.env.NEXT_PUBLIC_APP_URL}/api/jobs/weekly-summary`;
  return client.publishJSON({
    url: destination,
    method: 'POST',
    body: { source: 'weekly-summary-schedule' },
  });
}

export async function scheduleWeeklySummary() {
  const client = getQStashClient();
  const destination = `${process.env.NEXT_PUBLIC_APP_URL}/api/jobs/weekly-summary`;
  return client.schedules.create({
    // A fixed ID updates the same schedule instead of adding another.
    scheduleId: 'forgefit-weekly-summary',
    destination,
    cron: '0 9 * * 1',
    method: 'POST',
    body: JSON.stringify({ source: 'weekly-summary-schedule' }),
  });
}
