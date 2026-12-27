import 'server-only';

import { Resend } from 'resend';

export function getResend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is not configured');
  }
  return new Resend(process.env.RESEND_API_KEY);
}

export async function sendWeeklySummary({ to, name, workoutCount, completedCount }) {
  const resend = getResend();
  const safeName = name
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ForgeFit <onboarding@resend.dev>',
    to,
    subject: 'Your weekly ForgeFit summary',
    html: `
      <h1>Your week in motion</h1>
      <p>Hi ${safeName},</p>
      <p>You planned ${workoutCount} workouts and completed ${completedCount} this week.</p>
      <p>Keep building momentum.</p>
    `,
  });
}
