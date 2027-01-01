'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { deleteMessage, markThreadRead, sendMessage, setBlocked } from '../app/message-actions';
import { createClient } from '../lib/supabase/client';
import { buttonStyle, cardStyle, inputStyle, pageStyle, rowStyle } from '../lib/ui';
import { useAction } from '../lib/use-action';

export default function Chat({ other, messages, userId, blocked }) {
  const router = useRouter();
  const { act, busy, message } = useAction();
  const unread = messages.some((m) => m.recipient_id === userId && !m.read_at);

  useEffect(() => {
    if (unread) markThreadRead(other.id);
  }, [unread, other.id]);

  // Reload when a new message arrives.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`chat:${userId}:${other.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: `recipient_id=eq.${userId}` },
        () => router.refresh()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, other.id, router]);

  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form).get('body');
    if (await act(() => sendMessage({ to: other.id, body }))) form.reset();
  }

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard/messages">← All messages</Link></p>
      <div style={{ ...rowStyle, justifyContent: 'space-between' }}>
        <h1>{other.display_name}</h1>
        <button style={buttonStyle} disabled={busy} onClick={() => act(() => setBlocked({ userId: other.id, blocked: !blocked }))}>
          {blocked ? 'Unblock' : 'Block'}
        </button>
      </div>

      {messages.length === 0 && <p>No messages yet.</p>}
      {messages.map((m) => {
        const mine = m.sender_id === userId;
        return (
          <div key={m.id} className="panel" style={{ ...cardStyle, width: 'fit-content', maxWidth: '80%', marginLeft: mine ? 'auto' : 0 }}>
            <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.body}</p>
            <small style={{ color: '#888' }} suppressHydrationWarning>{new Date(m.created_at).toLocaleString('en-GB')}</small>
            {mine && (
              <button style={{ ...buttonStyle, marginLeft: 8, padding: '2px 8px' }} disabled={busy} onClick={() => window.confirm('Delete this message for both of you?') && act(() => deleteMessage(m.id))}>Delete</button>
            )}
          </div>
        );
      })}

      {blocked ? (
        <p>You blocked this member. Unblock to send messages.</p>
      ) : (
        <form style={rowStyle} onSubmit={send}>
          <textarea style={{ ...inputStyle, width: '100%' }} name="body" rows={3} maxLength={2000} placeholder="Write a message" aria-label="Message" required />
          <button className="primary-button" disabled={busy}>Send</button>
        </form>
      )}
      {message && <p role="alert">{message}</p>}
    </main>
  );
}
