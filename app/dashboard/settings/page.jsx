import Link from 'next/link';
import { redirect } from 'next/navigation';
import EmailSettings from '../../../components/EmailSettings';
import { createClient } from '../../../lib/supabase/server';
import { pageStyle } from '../../../lib/ui';

export const metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  const isStaff = ['moderator', 'admin'].includes(profile?.role);

  return (
    <>
      <EmailSettings weeklyEmail={!user.app_metadata?.weekly_email_opt_out} />
      <p style={pageStyle}>
        <Link href="/dashboard/coaching">Coaching</Link> · <Link href="/privacy">Privacy policy</Link>
        {isStaff && <> · <Link href="/dashboard/admin">Moderation</Link></>}
      </p>
    </>
  );
}
