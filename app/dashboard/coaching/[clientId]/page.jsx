import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '../../../../lib/supabase/server';
import { cardStyle, pageStyle } from '../../../../lib/ui';

export const metadata = { title: 'Client progress' };

const date = (value) => (value ? new Date(value).toLocaleDateString('en-GB') : 'Not scheduled');

export default async function ClientPage({ params }) {
  const { clientId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Require an accepted invitation, even for admins.
  const [{ data: link }, { data: me }] = await Promise.all([
    supabase
      .from('coach_clients')
      .select('id')
      .match({ coach_id: user.id, client_id: clientId, status: 'active' })
      .maybeSingle(),
    supabase.from('profiles').select('role').eq('id', user.id).single(),
  ]);
  if (!link || !['coach', 'admin'].includes(me?.role)) notFound();

  const [person, workouts, meals, plans] = await Promise.all([
    supabase.from('public_profiles').select('display_name').eq('id', clientId).single(),
    supabase.from('workout_sessions').select('*, workout_exercises(*)').eq('user_id', clientId)
      .order('created_at', { ascending: false }).limit(30),
    supabase.from('meal_logs').select('*').eq('user_id', clientId)
      .order('logged_at', { ascending: false }).limit(40),
    supabase.from('diet_plans').select('*, diet_plan_meals(*)').eq('user_id', clientId),
  ]);
  const failed = [workouts, meals, plans].find((result) => result.error);
  if (failed) throw failed.error;

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard/coaching">← Back to coaching</Link></p>
      <h1>{person.data?.display_name || 'Client'}</h1>

      <section className="panel" style={cardStyle}>
        <h2>Workouts</h2>
        {workouts.data.length === 0 && <p>None yet.</p>}
        {workouts.data.map((w) => (
          <div key={w.id}>
            <p><strong>{w.title}</strong> · {date(w.scheduled_for)} · {w.duration_minutes} min · {w.completed_at ? 'Completed' : 'Open'}</p>
            <ul>
              {w.workout_exercises.map((e) => (
                <li key={e.id}>{e.exercise_name}{e.sets ? ` · ${e.sets} sets` : ''}{e.reps ? ` · ${e.reps} reps` : ''}{e.weight_kg !== null ? ` · ${Number(e.weight_kg)} kg` : ''}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="panel" style={cardStyle}>
        <h2>Recent meals</h2>
        {meals.data.length === 0 && <p>None yet.</p>}
        <ul>
          {meals.data.map((m) => (
            <li key={m.id}>{date(m.logged_at)} · {m.meal_type}: {m.name} ({m.calories} kcal, {m.protein_grams}g protein)</li>
          ))}
        </ul>
      </section>

      <section className="panel" style={cardStyle}>
        <h2>Diet plans</h2>
        {plans.data.length === 0 && <p>None yet.</p>}
        {plans.data.map((plan) => (
          <div key={plan.id}>
            <p><strong>{plan.title}</strong></p>
            <ul>
              {plan.diet_plan_meals.map((m) => <li key={m.id}>{m.meal_type}: {m.meal_name} ({m.calories} kcal)</li>)}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
