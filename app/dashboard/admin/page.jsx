import { notFound, redirect } from 'next/navigation';
import ModerationPanel from '../../../components/ModerationPanel';
import { createClient } from '../../../lib/supabase/server';

export const metadata = { title: 'Moderation' };

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (!['moderator', 'admin'].includes(me?.role)) notFound();

  const latest = (table, columns) =>
    supabase.from(table).select(columns).order('created_at', { ascending: false }).limit(50);

  const [blogs, recipes, posts, replies] = await Promise.all([
    latest('blog_posts', 'id, title, status').in('status', ['published', 'removed']),
    latest('recipes', 'id, title, status').in('status', ['published', 'removed']),
    latest('forum_posts', 'id, body, status').in('status', ['published', 'removed']),
    latest('forum_replies', 'id, body'),
  ]);
  const failed = [blogs, recipes, posts, replies].find((result) => result.error);
  if (failed) throw failed.error;

  const toItems = (rows) =>
    rows.map((row) => ({ id: row.id, status: row.status || null, text: (row.title || row.body).slice(0, 200) }));

  let members = null;
  if (me.role === 'admin') {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, role')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    members = data;
  }

  return (
    <ModerationPanel
      userId={user.id}
      members={members}
      sections={[
        { type: 'blog', title: 'Blog posts', items: toItems(blogs.data) },
        { type: 'recipe', title: 'Shared recipes', items: toItems(recipes.data) },
        { type: 'forum', title: 'Forum posts', items: toItems(posts.data) },
        { type: 'reply', title: 'Replies', items: toItems(replies.data) },
      ]}
    />
  );
}
