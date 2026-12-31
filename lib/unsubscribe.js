import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

// Signs each link so people can only unsubscribe themselves.
function sign(userId) {
  const secret =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('SUPABASE_SECRET_KEY is not configured');
  return createHmac('sha256', secret).update(`unsubscribe:${userId}`).digest('hex');
}

export function getUnsubscribeUrl(userId) {
  const url = new URL('/api/unsubscribe', process.env.NEXT_PUBLIC_APP_URL);
  url.searchParams.set('user', userId);
  url.searchParams.set('token', sign(userId));
  return url.toString();
}

export function isValidUnsubscribeToken(userId, token) {
  if (!userId || !token) return false;
  const expected = Buffer.from(sign(userId));
  const received = Buffer.from(token);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
