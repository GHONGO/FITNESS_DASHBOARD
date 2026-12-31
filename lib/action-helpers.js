import 'server-only';

import { ZodError } from 'zod';
import { createClient } from './supabase/server';
import { consumeRateLimit } from './rate-limit';
import { captureServerError } from './observability';

export class UserError extends Error {}

// Resolves to { data } or { error }, so users see a useful message.
export async function run(name, work) {
  try {
    return { data: (await work()) ?? null };
  } catch (error) {
    if (error instanceof UserError) return { error: error.message };
    if (error instanceof ZodError) {
      const field = String(error.issues[0]?.path[0] || 'entry');
      return { error: `Please check this field: ${field}.` };
    }
    captureServerError(error, { action: name });
    return { error: 'Something went wrong. Please try again.' };
  }
}

export async function requireUser(action) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new UserError('Please sign in again.');

  const limit = await consumeRateLimit(`mutation:${action}:${user.id}`, 30, 60);
  if (!limit.allowed) throw new UserError('Too many requests. Please try again shortly.');

  return { supabase, user };
}
