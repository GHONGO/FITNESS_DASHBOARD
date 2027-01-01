'use client';

import Link from 'next/link';
import { endCoaching, inviteClient, respondToInvite } from '../app/coaching-actions';
import { buttonStyle, cardStyle, inputStyle, pageStyle, rowStyle } from '../lib/ui';
import { useAction } from '../lib/use-action';

const line = { ...rowStyle, justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #303030' };

export default function Coaching({ coaches, clients, canCoach }) {
  const { act, busy, message } = useAction();

  async function invite(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = new FormData(form).get('email');
    if (await act(() => inviteClient(email), 'Invitation sent.')) form.reset();
  }

  const endButton = (item) => (
    <button style={buttonStyle} disabled={busy} onClick={() => window.confirm(`End coaching with ${item.name}?`) && act(() => endCoaching(item.id))}>
      {item.status === 'pending' ? 'Cancel' : 'End'}
    </button>
  );

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard">← Back to dashboard</Link></p>
      <h1>Coaching</h1>
      {message && <p role="status">{message}</p>}

      <section className="panel" style={cardStyle}>
        <h2>Your coaches</h2>
        <p style={{ color: '#888' }}>A coach you accept can view your workouts, meals and diet plans. They cannot change them.</p>
        {coaches.length === 0 && <p>No coaches or invitations.</p>}
        {coaches.map((item) => (
          <div key={item.id} style={line}>
            <span>{item.name}{item.status === 'pending' ? ' invited you' : ''}</span>
            {item.status === 'pending' ? (
              <span style={rowStyle}>
                <button className="primary-button" disabled={busy} onClick={() => act(() => respondToInvite({ id: item.id, accept: true }))}>Accept</button>
                <button style={buttonStyle} disabled={busy} onClick={() => act(() => respondToInvite({ id: item.id, accept: false }))}>Decline</button>
              </span>
            ) : endButton(item)}
          </div>
        ))}
      </section>

      {canCoach && (
        <section className="panel" style={cardStyle}>
          <h2>Your clients</h2>
          <form style={{ ...rowStyle, marginBottom: 10 }} onSubmit={invite}>
            <input style={{ ...inputStyle, flex: '1 1 220px' }} name="email" type="email" placeholder="Client’s email" aria-label="Client email" required />
            <button className="primary-button" disabled={busy}>Invite</button>
          </form>
          {clients.length === 0 && <p>No clients yet.</p>}
          {clients.map((item) => (
            <div key={item.id} style={line}>
              {item.status === 'active'
                ? <Link href={`/dashboard/coaching/${item.userId}`}>{item.name}</Link>
                : <span>{item.name} (waiting for a reply)</span>}
              {endButton(item)}
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
