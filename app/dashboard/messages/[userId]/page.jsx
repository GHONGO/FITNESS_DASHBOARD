import { notFound, redirect } from 'next/navigation';
import Chat from '../../../../components/Chat';
import { createClient } from '../../../../lib/supabase/server';

export const metadata = { title: 'Conversation' };

export default async function ConversationPage({ params }) {
  const { userId: otherId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Checked before otherId is used in a filter below.
  const { data: other } = await supabase
    .from('public_profiles')
    .select('id, display_name')
    .eq('id', otherId)
    .maybeSingle();
  if (!other || other.id === user.id) notFound();

  const [messages, block] = await Promise.all([
    supabase
      .from('direct_messages')
      .select('*')
      .or(`and(sender_id.eq.${user.id},recipient_id.eq.${other.id}),and(sender_id.eq.${other.id},recipient_id.eq.${user.id})`)
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('message_blocks').select('blocked_id').match({ blocker_id: user.id, blocked_id: other.id }).maybeSingle(),
  ]);
  if (messages.error) throw messages.error;

  return <Chat other={other} messages={messages.data.reverse()} userId={user.id} blocked={Boolean(block.data)} />;
}
