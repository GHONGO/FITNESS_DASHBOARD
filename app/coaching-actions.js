'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser, run, UserError } from '../lib/action-helpers';
import { createAdminClient } from '../lib/supabase/admin';
import { captureServerError } from '../lib/observability';

const PAGE = '/dashboard/coaching';

async function notify(userId, title) {
  const { error } = await createAdminClient()
    .from('notifications')
    .insert({ user_id: userId, type: 'coaching', title, action_url: PAGE });
  if (error) captureServerError(error, { area: 'coaching-notice' });
}

async function nameOf(supabase, userId) {
  const { data } = await supabase.from('public_profiles').select('display_name').eq('id', userId).single();
  return data?.display_name || 'A member';
}

// Relationships are only ever written here, after the checks below.
export async function inviteClient(email) {
  return run('inviteClient', async () => {
    const address = z.string().trim().email().parse(email);
    const { supabase, user } = await requireUser('coach-invite');

    const { data: me, error: roleError } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (roleError) throw roleError;
    if (!['coach', 'admin'].includes(me.role)) throw new UserError('Only coaches can invite clients.');

    const admin = createAdminClient();
    const { data: clientId, error: findError } = await admin.rpc('find_user_id_by_email', { lookup: address });
    if (findError) throw findError;
    if (!clientId) throw new UserError('No member has that email address.');
    if (clientId === user.id) throw new UserError('You cannot coach yourself.');

    const { data: existing, error: readError } = await admin
      .from('coach_clients')
      .select('status')
      .match({ coach_id: user.id, client_id: clientId })
      .maybeSingle();
    if (readError) throw readError;
    if (existing?.status === 'active') throw new UserError('They are already your client.');
    if (existing?.status === 'pending') throw new UserError('You already invited them.');

    const { error } = await admin
      .from('coach_clients')
      .upsert({ coach_id: user.id, client_id: clientId, status: 'pending' }, { onConflict: 'coach_id,client_id' });
    if (error) throw error;

    await notify(clientId, `${await nameOf(supabase, user.id)} invited you to be their client`);
    revalidatePath(PAGE);
  });
}

// Only the invited person can accept or decline.
export async function respondToInvite(input) {
  return run('respondToInvite', async () => {
    const values = z.object({ id: z.string().uuid(), accept: z.boolean() }).parse(input);
    const { supabase, user } = await requireUser('coaching');

    const { data, error } = await createAdminClient()
      .from('coach_clients')
      .update({ status: values.accept ? 'active' : 'ended' })
      .match({ id: values.id, client_id: user.id, status: 'pending' })
      .select('coach_id')
      .single();
    if (error) throw error;

    await notify(data.coach_id, `${await nameOf(supabase, user.id)} ${values.accept ? 'accepted' : 'declined'} your invitation`);
    revalidatePath(PAGE);
  });
}

// Either side can end the relationship at any time.
export async function endCoaching(id) {
  return run('endCoaching', async () => {
    const relationshipId = z.string().uuid().parse(id);
    const { user } = await requireUser('coaching');

    const { error } = await createAdminClient()
      .from('coach_clients')
      .update({ status: 'ended' })
      .eq('id', relationshipId)
      .or(`coach_id.eq.${user.id},client_id.eq.${user.id}`)
      .select('id')
      .single();
    if (error) throw error;
    revalidatePath(PAGE);
  });
}
