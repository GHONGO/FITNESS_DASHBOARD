import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { cardStyle, pageStyle } from '../../../lib/ui';

export const metadata = { title: 'History' };

const SIZE = 50;
const date = (value) => new Date(value).toLocaleDateString('en-GB');

export default async function HistoryPage({ searchParams }) {
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page, 10) || 1);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Ask for one extra row to know whether an older page exists.
  const from = (page - 1) * SIZE;
  const older = (table, order) =>
    supabase.from(table).select('*').eq('user_id', user.id)
      .order(order, { ascending: false }).range(from, from + SIZE);

  const [workouts, meals] = await Promise.all([
    older('workout_sessions', 'created_at'),
    older('meal_logs', 'logged_at'),
  ]);
  if (workouts.error) throw workouts.error;
  if (meals.error) throw meals.error;
  const hasMore = workouts.data.length > SIZE || meals.data.length > SIZE;

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard">← Back to dashboard</Link></p>
      <h1>History · page {page}</h1>

      <section className="panel" style={cardStyle}>
        <h2>Workouts</h2>
        {workouts.data.length === 0 && <p>Nothing on this page.</p>}
        <ul>
          {workouts.data.slice(0, SIZE).map((w) => (
            <li key={w.id}>{date(w.created_at)} · {w.title} · {w.duration_minutes} min · {w.completed_at ? 'Completed' : 'Open'}</li>
          ))}
        </ul>
      </section>

      <section className="panel" style={cardStyle}>
        <h2>Meals</h2>
        {meals.data.length === 0 && <p>Nothing on this page.</p>}
        <ul>
          {meals.data.slice(0, SIZE).map((m) => (
            <li key={m.id}>{date(m.logged_at)} · {m.name} · {m.calories} kcal · {m.protein_grams}g protein</li>
          ))}
        </ul>
      </section>

      <p>
        {page > 1 && <Link href={`/dashboard/history?page=${page - 1}`}>← Newer</Link>}{' '}
        {hasMore && <Link href={`/dashboard/history?page=${page + 1}`}>Older →</Link>}
      </p>
    </main>
  );
}
