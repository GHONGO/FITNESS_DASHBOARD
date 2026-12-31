import { notFound, redirect } from 'next/navigation';
import Thread from '../../../../components/Thread';
import { createClient } from '../../../../lib/supabase/server';

export const metadata = { title: 'Discussion' };

export default async function ThreadPage({ params }) {
  const { postId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: post } = await supabase
    .from('forum_posts')
    .select('*, profiles:author(display_name)')
    .eq('id', postId)
    .eq('status', 'published')
    .maybeSingle();
  if (!post) notFound();

  const { data: replies, error } = await supabase
    .from('forum_replies')
    .select('*, profiles:author(display_name)')
    .eq('post_id', postId)
    .order('created_at')
    .limit(500);
  if (error) throw error;

  return <Thread post={post} replies={replies} userId={user.id} />;
}
