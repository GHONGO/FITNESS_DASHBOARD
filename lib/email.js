import 'server-only';

import { Resend } from 'resend';

export function getResend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is not configured');
  }
  return new Resend(process.env.RESEND_API_KEY);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildMessage({ to, name, workoutCount, completedCount, unsubscribeUrl }) {
  return {
    from: process.env.RESEND_FROM_EMAIL || 'ForgeFit <onboarding@resend.dev>',
    to,
    subject: 'Your weekly ForgeFit summary',
    headers: {
      'List-Unsubscribe': `<${unsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
    html: `
      <h1>Your week in motion</h1>
      <p>Hi ${escapeHtml(name)},</p>
      <p>You planned ${workoutCount} workouts and completed ${completedCount} this week.</p>
      <p>Keep building momentum.</p>
      <p style="font-size:12px"><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe from weekly summaries</a></p>
    `,
  };
}

// Sends up to 100 emails in one request and reports how many were accepted.
export async function sendWeeklySummaries(recipients, idempotencyKey) {
  if (recipients.length === 0) return { sent: 0, failed: 0 };

  const { data, error } = await getResend().batch.send(recipients.map(buildMessage), {
    idempotencyKey,
    batchValidation: 'permissive',
  });

  // Resend returns errors instead of throwing them.
  if (error) throw new Error(`Resend: ${error.message}`);

  const rejected = data.errors || [];
  rejected.forEach((item) => console.error(`Resend rejected an email: ${item.message}`));
  return { sent: recipients.length - rejected.length, failed: rejected.length };
}
