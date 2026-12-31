'use client';

import Link from 'next/link';
import { addReply, deleteReply } from '../app/community-actions';
import { buttonStyle, cardStyle, inputStyle, pageStyle, rowStyle } from '../lib/ui';
import { useAction } from '../lib/use-action';

const when = (value) => new Date(value).toLocaleDateString('en-GB');

export default function Thread({ post, replies, userId }) {
  const { act, busy, message } = useAction();

  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form).get('body');
    if (await act(() => addReply({ postId: post.id, body }))) form.reset();
  }

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard">← Back to dashboard</Link></p>
      <article className="panel" style={cardStyle}>
        <strong>{post.profiles?.display_name || 'ForgeFit member'}</strong>{' '}
        <small suppressHydrationWarning>{when(post.created_at)}</small>
        <p>{post.body}</p>
      </article>

      <h2>Replies</h2>
      {replies.length === 0 && <p>No replies yet.</p>}
      {replies.map((reply) => (
        <article key={reply.id} className="panel" style={cardStyle}>
          <strong>{reply.profiles?.display_name || 'ForgeFit member'}</strong>{' '}
          <small suppressHydrationWarning>{when(reply.created_at)}</small>
          <p style={{ whiteSpace: 'pre-wrap' }}>{reply.body}</p>
          {reply.author_id === userId && (
            <button style={buttonStyle} disabled={busy} onClick={() => window.confirm('Delete this reply?') && act(() => deleteReply(reply.id))}>Delete</button>
          )}
        </article>
      ))}

      <form style={rowStyle} onSubmit={send}>
        <textarea style={{ ...inputStyle, width: '100%' }} name="body" rows={3} maxLength={2000} placeholder="Write a reply" aria-label="Reply" required />
        <button className="primary-button" disabled={busy}>Reply</button>
      </form>
      {message && <p role="alert">{message}</p>}
    </main>
  );
}
