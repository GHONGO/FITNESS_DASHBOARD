'use client';

import Link from 'next/link';
import { moderate, setRole } from '../app/admin-actions';
import { buttonStyle, cardStyle, inputStyle, pageStyle, rowStyle } from '../lib/ui';
import { useAction } from '../lib/use-action';

const line = { ...rowStyle, justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #303030' };

export default function ModerationPanel({ sections, members, userId }) {
  const { act, busy, message } = useAction();

  function change(type, item) {
    const action = item.status === 'removed' ? 'restore' : 'remove';
    const question = type === 'reply' ? 'Delete this reply permanently?' : `${action === 'remove' ? 'Take down' : 'Restore'} this item?`;
    if (window.confirm(question)) act(() => moderate({ type, id: item.id, action }), 'Done.');
  }

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard">← Back to dashboard</Link></p>
      <h1>Moderation</h1>
      {message && <p role="status">{message}</p>}

      {sections.map(({ type, title, items }) => (
        <section key={type} className="panel" style={cardStyle}>
          <h2>{title}</h2>
          {items.length === 0 && <p>Nothing here.</p>}
          {items.map((item) => (
            <div key={item.id} style={line}>
              <span style={{ flex: '1 1 240px', overflowWrap: 'anywhere' }}>
                {item.text}
                {item.status === 'removed' && <strong style={{ color: 'var(--red)' }}> (taken down)</strong>}
              </span>
              <button style={buttonStyle} disabled={busy} onClick={() => change(type, item)}>
                {type === 'reply' ? 'Delete' : item.status === 'removed' ? 'Restore' : 'Take down'}
              </button>
            </div>
          ))}
        </section>
      ))}

      {members && (
        <section className="panel" style={cardStyle}>
          <h2>Members and roles</h2>
          {members.map((member) => (
            <div key={member.id} style={line}>
              <span>{member.display_name}</span>
              <select
                style={inputStyle}
                aria-label={`Role for ${member.display_name}`}
                value={member.role}
                disabled={busy || member.id === userId}
                onChange={(event) => {
                  const role = event.target.value;
                  if (window.confirm(`Make ${member.display_name} a ${role}?`)) {
                    act(() => setRole({ userId: member.id, role }), 'Role updated.');
                  }
                }}
              >
                {['member', 'coach', 'moderator', 'admin'].map((role) => <option key={role}>{role}</option>)}
              </select>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
