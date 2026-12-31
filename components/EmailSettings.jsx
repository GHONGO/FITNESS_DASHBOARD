'use client';

import Link from 'next/link';
import { setWeeklyEmail } from '../app/community-actions';
import { cardStyle, pageStyle, rowStyle } from '../lib/ui';
import { useAction } from '../lib/use-action';

export default function EmailSettings({ weeklyEmail }) {
  const { act, busy, message } = useAction();

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard">← Back to dashboard</Link></p>
      <h1>Email preferences</h1>
      <section className="panel" style={cardStyle}>
        <label style={rowStyle}>
          <input
            type="checkbox"
            checked={weeklyEmail}
            disabled={busy}
            onChange={(event) => {
              const enabled = event.target.checked;
              act(() => setWeeklyEmail(enabled), 'Saved.');
            }}
          />
          Send me the weekly summary email
        </label>
        {message && <p role="status">{message}</p>}
      </section>
    </main>
  );
}
