import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { cardStyle, inputStyle, pageStyle, rowStyle } from '../../../lib/ui';

export const metadata = { title: 'Messages' };

export default async function MessagesPage({ searchParams }) {
  const { q = '' } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: recent, error } = await supabase
    .from('direct_messages')
    .select('sender_id, recipient_id, body, read_at')
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;

  // Newest first, so the first message seen for each person is the latest.
  const threads = new Map();
  recent.forEach((m) => {
    const otherId = m.sender_id === user.id ? m.recipient_id : m.sender_id;
    const thread = threads.get(otherId) || { id: otherId, last: m.body, unread: 0 };
    if (m.recipient_id === user.id && !m.read_at) thread.unread += 1;
    threads.set(otherId, thread);
  });

  const term = String(q).trim().slice(0, 60);
  const [known, found] = await Promise.all([
    supabase.from('public_profiles').select('id, display_name').in('id', [...threads.keys()]),
    term.length >= 2
      ? supabase.from('public_profiles').select('id, display_name')
          .ilike('display_name', `%${term.replace(/[%_\\]/g, '\\$&')}%`)
          .neq('id', user.id)
          .limit(20)
      : { data: [] },
  ]);
  const names = new Map((known.data || []).map((p) => [p.id, p.display_name]));

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard">← Back to dashboard</Link></p>
      <h1>Messages</h1>

      <form style={{ ...rowStyle, marginBottom: 12 }}>
        <input style={{ ...inputStyle, flex: '1 1 220px' }} name="q" defaultValue={term} minLength={2} placeholder="Find a member by name" aria-label="Find a member" />
        <button className="primary-button">Search</button>
      </form>
      {term.length >= 2 && (
        <section className="panel" style={cardStyle}>
          {found.data?.length ? found.data.map((p) => (
            <p key={p.id}><Link href={`/dashboard/messages/${p.id}`}>{p.display_name}</Link></p>
          )) : <p>No members found.</p>}
        </section>
      )}

      {threads.size === 0 && <p>No conversations yet.</p>}
      {[...threads.values()].map((thread) => (
        <Link key={thread.id} href={`/dashboard/messages/${thread.id}`} className="panel" style={{ ...cardStyle, display: 'block' }}>
          <strong>{names.get(thread.id) || 'ForgeFit member'}</strong>
          {thread.unread > 0 && <span style={{ color: 'var(--red)' }}> · {thread.unread} new</span>}
          <div style={{ color: '#888' }}>{thread.last.slice(0, 100)}</div>
        </Link>
      ))}
    </main>
  );
}
