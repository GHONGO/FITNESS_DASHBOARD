'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser, run, UserError } from '../lib/action-helpers';
import { createAdminClient } from '../lib/supabase/admin';
import { captureServerError } from '../lib/observability';

const idSchema = z.string().uuid();

const CONTENT = {
  blog: { table: 'blog_posts', owner: 'author_id', label: 'blog post' },
  recipe: { table: 'recipes', owner: 'author_id', label: 'recipe' },
  forum: { table: 'forum_posts', owner: 'author_id', label: 'forum post' },
  reply: { table: 'forum_replies', owner: 'author_id', label: 'reply' },
};

// The role is read from the database on every call, never taken from the browser.
async function requireRole(roles) {
  const { supabase, user } = await requireUser('moderation');
  const { data, error } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (error) throw error;
  if (!roles.includes(data.role)) throw new UserError('You do not have permission to do that.');
  return { supabase, user };
}

async function record(actorId, action, type, entityId, metadata = {}) {
  const { error } = await createAdminClient()
    .from('audit_logs')
    .insert({ actor_id: actorId, action, entity_type: type, entity_id: entityId, metadata });
  if (error) captureServerError(error, { area: 'audit-log' });
}

function refresh() {
  revalidatePath('/dashboard', 'layout');
  revalidatePath('/blog', 'layout');
  revalidatePath('/sitemap.xml');
}

export async function moderate(input) {
  return run('moderate', async () => {
    const values = z
      .object({
        type: z.enum(['blog', 'recipe', 'forum', 'reply']),
        id: idSchema,
        action: z.enum(['remove', 'restore']),
      })
      .parse(input);
    const { supabase, user } = await requireRole(['moderator', 'admin']);
    const { table, owner, label } = CONTENT[values.type];

    // Replies have no status, so removing one deletes it.
    const query =
      values.type === 'reply'
        ? supabase.from(table).delete()
        : supabase.from(table).update({ status: values.action === 'remove' ? 'removed' : 'published' });
    const { data, error } = await query.eq('id', values.id).select(owner).single();
    if (error) throw error;

    await record(user.id, values.action, values.type, values.id);

    if (data[owner] !== user.id) {
      const { error: noticeError } = await createAdminClient().from('notifications').insert({
        user_id: data[owner],
        type: 'moderation',
        title: `A moderator ${values.action === 'remove' ? 'removed' : 'restored'} your ${label}`,
      });
      if (noticeError) captureServerError(noticeError, { area: 'moderation-notice' });
    }
    refresh();
  });
}

export async function setRole(input) {
  return run('setRole', async () => {
    const values = z
      .object({ userId: idSchema, role: z.enum(['member', 'coach', 'moderator', 'admin']) })
      .parse(input);
    const { user } = await requireRole(['admin']);
    if (values.userId === user.id) throw new UserError('You cannot change your own role.');

    const { error } = await createAdminClient()
      .from('profiles')
      .update({ role: values.role })
      .eq('id', values.userId);
    if (error) throw error;

    await record(user.id, 'set_role', 'profile', values.userId, { role: values.role });
    refresh();
  });
}
