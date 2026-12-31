'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { updateProfile } from '../app/actions';
import { uploadImage } from '../lib/upload';

const field = {
  display: 'block', width: '100%', marginTop: 6, padding: '11px 12px',
  background: '#181818', color: '#fff', border: '1px solid #303030', borderRadius: 6,
};
const label = { display: 'block', marginBottom: 16, fontSize: 13 };

export default function ProfileForm({ profile }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(profile.display_name || '');
  const [goal, setGoal] = useState(profile.goal || '');
  const [weeklyGoal, setWeeklyGoal] = useState(profile.weekly_goal ?? '');
  const [avatar, setAvatar] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setMessage('');

    if (avatar && avatar.size > 5 * 1024 * 1024) {
      setMessage('The photo must be 5 MB or smaller.');
      return;
    }

    setSaving(true);
    try {
      const avatarAssetId = avatar ? await uploadImage(avatar, 'avatars') : null;
      const result = await updateProfile({
        displayName,
        goal,
        weeklyGoal: weeklyGoal === '' ? null : Number(weeklyGoal),
        avatarAssetId,
      });
      if (result.error) throw new Error(result.error);
      setAvatarUrl(result.data.avatar_url);
      setAvatar(null);
      form.querySelector('input[type="file"]').value = '';
      setMessage('Saved.');
      router.refresh();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main style={{ maxWidth: 460, margin: '40px auto', padding: '0 20px' }}>
      <p><Link href="/dashboard">← Back to dashboard</Link></p>
      <section className="panel" style={{ padding: 24 }}>
        <h1>Your profile</h1>
        {avatarUrl && (
          <img src={avatarUrl} alt="Your photo" width={80} height={80} style={{ borderRadius: '50%', objectFit: 'cover' }} />
        )}
        <form onSubmit={save}>
          <label style={label}>
            Photo (JPG, PNG or WebP)
            <input type="file" accept="image/jpeg,image/png,image/webp" style={field} onChange={(e) => setAvatar(e.target.files?.[0] || null)} />
          </label>
          <label style={label}>
            Display name (other members can see this)
            <input style={field} value={displayName} onChange={(e) => setDisplayName(e.target.value)} minLength={2} maxLength={60} required />
          </label>
          <label style={label}>
            Training goal (private)
            <textarea style={field} value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={200} rows={3} />
          </label>
          <label style={label}>
            Workouts per week (private)
            <input style={field} type="number" min="1" max="14" step="1" value={weeklyGoal} onChange={(e) => setWeeklyGoal(e.target.value)} />
          </label>
          <button className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button>
        </form>
        {message && <p role="status">{message}</p>}
      </section>
    </main>
  );
}
