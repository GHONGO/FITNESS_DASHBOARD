import { redirect } from 'next/navigation';
import TrainingPlanner from '../../../components/TrainingPlanner';
import { createClient } from '../../../lib/supabase/server';

export const metadata = { title: 'Training calendar' };

export default async function TrainingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data, error } = await supabase
    .from('workout_sessions')
    .select('*, workout_exercises(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw error;

  return <TrainingPlanner workouts={data} />;
}
