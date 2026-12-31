'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser, run } from '../lib/action-helpers';
import { createAdminClient } from '../lib/supabase/admin';

const idSchema = z.string().uuid();
const replySchema = z.object({ postId: idSchema, body: z.string().trim().min(1).max(2000) });

export async function toggleLike(postId) {
  return run('toggleLike', async () => {
    const id = idSchema.parse(postId);
    const { supabase, user } = await requireUser('like');
    const mine = { post_id: id, user_id: user.id, reaction: 'like' };

    const { data: removed, error: removeError } = await supabase
      .from('forum_post_reactions')
      .delete()
      .match(mine)
      .select('id');
    if (removeError) throw removeError;

    if (removed.length === 0) {
      const { error } = await supabase.from('forum_post_reactions').insert(mine);
      // 23505: a double click already added the like.
      if (error && error.code !== '23505') throw error;
    }

    const { data: post, error } = await supabase
      .from('forum_posts')
      .select('like_count')
      .eq('id', id)
      .single();
    if (error) throw error;
    revalidatePath('/dashboard');
    return { liked: removed.length === 0, likes: post.like_count };
  });
}

export async function addReply(input) {
  return run('addReply', async () => {
    const values = replySchema.parse(input);
    const { supabase, user } = await requireUser('reply');
    const { error } = await supabase
      .from('forum_replies')
      .insert({ post_id: values.postId, author_id: user.id, body: values.body });
    if (error) throw error;
    revalidatePath(`/dashboard/community/${values.postId}`);
  });
}

export async function deleteReply(replyId) {
  return run('deleteReply', async () => {
    const id = idSchema.parse(replyId);
    const { supabase, user } = await requireUser('reply');
    const { error } = await supabase.from('forum_replies').delete().eq('id', id).eq('author_id', user.id);
    if (error) throw error;
  });
}

export async function markNotificationsRead() {
  return run('markNotificationsRead', async () => {
    const { supabase, user } = await requireUser('notifications');
    const { error } = await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .is('read_at', null);
    if (error) throw error;
    revalidatePath('/dashboard');
  });
}

export async function setWeeklyEmail(enabled) {
  return run('setWeeklyEmail', async () => {
    const value = z.boolean().parse(enabled);
    const { user } = await requireUser('settings');
    // app_metadata can only be written with the server's secret key.
    const { error } = await createAdminClient().auth.admin.updateUserById(user.id, {
      app_metadata: { weekly_email_opt_out: !value },
    });
    if (error) throw error;
    revalidatePath('/dashboard/settings');
  });
}
