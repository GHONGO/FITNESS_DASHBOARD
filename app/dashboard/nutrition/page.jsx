import { redirect } from 'next/navigation';
import DietPlanner from '../../../components/DietPlanner';
import { createClient } from '../../../lib/supabase/server';

export const metadata = { title: 'Diet plans' };

export default async function NutritionPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data, error } = await supabase
    .from('diet_plans')
    .select('*, diet_plan_meals(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  if (error) throw error;

  return <DietPlanner plans={data} />;
}
