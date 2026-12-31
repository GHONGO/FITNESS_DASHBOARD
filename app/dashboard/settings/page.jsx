import { redirect } from 'next/navigation';
import EmailSettings from '../../../components/EmailSettings';
import { createClient } from '../../../lib/supabase/server';

export const metadata = { title: 'Email preferences' };

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  return <EmailSettings weeklyEmail={!user.app_metadata?.weekly_email_opt_out} />;
}
