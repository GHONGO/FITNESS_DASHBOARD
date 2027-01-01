'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser, run, UserError } from '../lib/action-helpers';

const idSchema = z.string().uuid();
const messageSchema = z.object({ to: idSchema, body: z.string().trim().min(1).max(2000) });

export async function sendMessage(input) {
  return run('sendMessage', async () => {
    const values = messageSchema.parse(input);
    const { supabase, user } = await requireUser('message');
    const { error } = await supabase
      .from('direct_messages')
      .insert({ sender_id: user.id, recipient_id: values.to, body: values.body });
    // 42501: the database refused it, because one side has blocked the other.
    if (error?.code === '42501') throw new UserError('You cannot message this member.');
    if (error) throw error;
    revalidatePath(`/dashboard/messages/${values.to}`);
  });
}

export async function deleteMessage(messageId) {
  return run('deleteMessage', async () => {
    const id = idSchema.parse(messageId);
    const { supabase, user } = await requireUser('message-delete');
    const { error } = await supabase.from('direct_messages').delete().eq('id', id).eq('sender_id', user.id);
    if (error) throw error;
  });
}

export async function markThreadRead(otherId) {
  return run('markThreadRead', async () => {
    const id = idSchema.parse(otherId);
    const { supabase, user } = await requireUser('message-read');
    const readAt = new Date().toISOString();

    const results = await Promise.all([
      supabase.from('direct_messages').update({ read_at: readAt })
        .eq('recipient_id', user.id).eq('sender_id', id).is('read_at', null),
      supabase.from('notifications').update({ read_at: readAt })
        .eq('user_id', user.id).eq('action_url', `/dashboard/messages/${id}`).is('read_at', null),
    ]);
    const failed = results.find((result) => result.error);
    if (failed) throw failed.error;
  });
}

export async function setBlocked(input) {
  return run('setBlocked', async () => {
    const values = z.object({ userId: idSchema, blocked: z.boolean() }).parse(input);
    const { supabase, user } = await requireUser('block');
    const row = { blocker_id: user.id, blocked_id: values.userId };

    const { error } = values.blocked
      ? await supabase.from('message_blocks').insert(row)
      : await supabase.from('message_blocks').delete().match(row);
    if (error && error.code !== '23505') throw error;
    revalidatePath(`/dashboard/messages/${values.userId}`);
  });
}
