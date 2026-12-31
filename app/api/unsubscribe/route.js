import { createAdminClient } from '../../../lib/supabase/admin';
import { isValidUnsubscribeToken } from '../../../lib/unsubscribe';
import { captureServerError } from '../../../lib/observability';
import { captureServerEvent } from '../../../lib/posthog-server';
import { logInfo } from '../../../lib/posthog-logger';

export const runtime = 'nodejs';

function page(content, status = 200) {
  return new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ForgeFit emails</title><body style="font-family:sans-serif;max-width:420px;margin:60px auto;padding:0 20px">${content}</body>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

function readLink(request) {
  const params = new URL(request.url).searchParams;
  const userId = params.get('user');
  return { userId, valid: isValidUnsubscribeToken(userId, params.get('token')) };
}

// Opening the link only asks for confirmation, because email scanners open links.
export async function GET(request) {
  if (!readLink(request).valid) return page('<p>This unsubscribe link is not valid.</p>', 400);
  return page(
    '<h1>Stop weekly summaries?</h1><form method="post"><button type="submit">Unsubscribe</button></form>'
  );
}

export async function POST(request) {
  const { userId, valid } = readLink(request);
  if (!valid) return page('<p>This unsubscribe link is not valid.</p>', 400);

  const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
    app_metadata: { weekly_email_opt_out: true },
  });
  if (error) {
    captureServerError(error, { route: 'unsubscribe' });
    return page('<p>Something went wrong. Please try again.</p>', 500);
  }
  logInfo('Weekly summary unsubscribe processed', { route: 'unsubscribe' });
  await captureServerEvent(userId, 'weekly_summary_unsubscribed');
  return page('<p>You will no longer receive weekly summaries.</p>');
}
