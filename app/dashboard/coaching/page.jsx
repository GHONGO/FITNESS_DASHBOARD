import { redirect } from 'next/navigation';
import Coaching from '../../../components/Coaching';
import { createClient } from '../../../lib/supabase/server';

export const metadata = { title: 'Coaching' };

export default async function CoachingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  const { data: rows, error } = await supabase
    .from('coach_clients')
    .select('id, coach_id, client_id, status')
    .or(`coach_id.eq.${user.id},client_id.eq.${user.id}`)
    .in('status', ['pending', 'active']);
  if (error) throw error;

  const ids = rows.map((row) => (row.coach_id === user.id ? row.client_id : row.coach_id));
  const { data: people } = await supabase.from('public_profiles').select('id, display_name').in('id', ids);
  const names = new Map((people || []).map((p) => [p.id, p.display_name]));

  const toItem = (row, otherId) => ({
    id: row.id,
    userId: otherId,
    status: row.status,
    name: names.get(otherId) || 'ForgeFit member',
  });

  return (
    <Coaching
      canCoach={['coach', 'admin'].includes(me?.role)}
      coaches={rows.filter((r) => r.client_id === user.id).map((r) => toItem(r, r.coach_id))}
      clients={rows.filter((r) => r.coach_id === user.id).map((r) => toItem(r, r.client_id))}
    />
  );
}
