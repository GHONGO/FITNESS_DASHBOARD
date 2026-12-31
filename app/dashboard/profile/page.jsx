import { redirect } from 'next/navigation';
import ProfileForm from '../../../components/ProfileForm';
import { createClient } from '../../../lib/supabase/server';

export const metadata = { title: 'Your profile' };

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('display_name, avatar_url, goal, weekly_goal')
    .eq('id', user.id)
    .single();
  if (error) throw error;

  return <ProfileForm profile={profile} />;
}
