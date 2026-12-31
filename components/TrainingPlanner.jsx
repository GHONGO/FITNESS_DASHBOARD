'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  addExercise,
  createWorkout,
  deleteExercise,
  deleteWorkout,
  rescheduleWorkout,
  toggleWorkout,
} from '../app/actions';

const input = {
  padding: '10px 12px', background: '#181818', color: '#fff',
  border: '1px solid #303030', borderRadius: 6, minWidth: 0, colorScheme: 'dark',
};
const button = { ...input, cursor: 'pointer' };
const row = { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' };

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const localDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return `${dayKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
const numberOrNull = (value) => (value === '' ? null : Number(value));

export default function TrainingPlanner({ workouts }) {
  const router = useRouter();
  // Set in the browser so dates use the visitor's time zone.
  const [month, setMonth] = useState(null);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const today = new Date();
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(dayKey(today));
  }, []);

  // Runs a server action, shows its error, and reloads the data.
  async function act(request) {
    setError('');
    setBusy(true);
    try {
      const result = await request();
      if (result.error) setError(result.error);
      else router.refresh();
      return !result.error;
    } catch {
      setError('Something went wrong. Please try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function schedule(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const ok = await act(() =>
      createWorkout({
        title: data.get('title'),
        category: data.get('category'),
        durationMinutes: Number(data.get('duration')),
        scheduledFor: new Date(`${selected}T${data.get('time')}`).toISOString(),
      })
    );
    if (ok) form.reset();
  }

  async function saveExercise(event, workoutId) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const ok = await act(() =>
      addExercise({
        workoutId,
        name: data.get('name'),
        sets: numberOrNull(data.get('sets')),
        reps: numberOrNull(data.get('reps')),
        weightKg: numberOrNull(data.get('weight')),
      })
    );
    if (ok) form.reset();
  }

  if (!month) return <main style={{ padding: 24 }}>Loading calendar...</main>;

  const year = month.getFullYear();
  const index = month.getMonth();
  const blanks = (month.getDay() + 6) % 7; // weeks start on Monday
  const days = new Date(year, index + 1, 0).getDate();
  const onDay = (key) =>
    workouts.filter((w) => w.scheduled_for && dayKey(new Date(w.scheduled_for)) === key);
  const unscheduled = workouts.filter((w) => !w.scheduled_for && !w.completed_at);

  function renderWorkout(workout) {
    const exercises = [...workout.workout_exercises].sort((a, b) => a.order_index - b.order_index);
    return (
      <article key={workout.id} className="panel" style={{ padding: 18, marginBottom: 12 }}>
        <div style={{ ...row, justifyContent: 'space-between' }}>
          <div>
            <strong>{workout.title}</strong>
            <div style={{ color: '#888', fontSize: 12 }}>
              {workout.category} · {workout.duration_minutes} min{workout.completed_at ? ' · Completed' : ''}
            </div>
          </div>
          <div style={row}>
            <button style={button} disabled={busy} onClick={() => act(() => toggleWorkout(workout.id))}>
              {workout.completed_at ? 'Reopen' : 'Mark complete'}
            </button>
            <button
              style={button}
              disabled={busy}
              onClick={() => window.confirm('Delete this workout and its exercises?') && act(() => deleteWorkout(workout.id))}
            >
              Delete
            </button>
          </div>
        </div>

        <label style={{ ...row, marginTop: 10, fontSize: 12 }}>
          Scheduled
          <input
            type="datetime-local"
            style={input}
            key={workout.scheduled_for}
            defaultValue={localDateTime(workout.scheduled_for)}
            onBlur={(event) => {
              const value = event.target.value;
              if (value === localDateTime(workout.scheduled_for)) return;
              act(() => rescheduleWorkout({ workoutId: workout.id, scheduledFor: value ? new Date(value).toISOString() : null }));
            }}
          />
        </label>

        <ul style={{ paddingLeft: 18 }}>
          {exercises.map((exercise) => (
            <li key={exercise.id} style={{ marginBottom: 6 }}>
              {exercise.exercise_name}
              {exercise.sets ? ` · ${exercise.sets} sets` : ''}
              {exercise.reps ? ` · ${exercise.reps} reps` : ''}
              {exercise.weight_kg !== null ? ` · ${Number(exercise.weight_kg)} kg` : ''}{' '}
              <button style={{ ...button, padding: '2px 8px' }} disabled={busy} aria-label={`Remove ${exercise.exercise_name}`} onClick={() => act(() => deleteExercise(exercise.id))}>×</button>
            </li>
          ))}
        </ul>

        <form style={row} onSubmit={(event) => saveExercise(event, workout.id)}>
          <input style={{ ...input, flex: '1 1 160px' }} name="name" placeholder="Exercise" aria-label="Exercise name" maxLength={120} required />
          <input style={{ ...input, width: 80 }} name="sets" type="number" min="1" max="100" placeholder="Sets" aria-label="Sets" />
          <input style={{ ...input, width: 80 }} name="reps" type="number" min="1" max="1000" placeholder="Reps" aria-label="Reps" />
          <input style={{ ...input, width: 90 }} name="weight" type="number" min="0" step="0.25" placeholder="kg" aria-label="Weight in kilograms" />
          <button style={button} disabled={busy}>Add</button>
        </form>
      </article>
    );
  }

  return (
    <main style={{ maxWidth: 820, margin: '24px auto', padding: '0 16px' }}>
      <p><Link href="/dashboard">← Back to dashboard</Link></p>
      <h1>Training calendar</h1>
      {error && <p role="alert" style={{ color: 'var(--red)' }}>{error}</p>}

      <div style={{ ...row, justifyContent: 'space-between', marginBottom: 10 }}>
        <button style={button} onClick={() => setMonth(new Date(year, index - 1, 1))} aria-label="Previous month">‹</button>
        <strong>{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</strong>
        <button style={button} onClick={() => setMonth(new Date(year, index + 1, 1))} aria-label="Next month">›</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name) => (
          <small key={name} style={{ textAlign: 'center', color: '#888' }}>{name}</small>
        ))}
        {Array.from({ length: blanks }, (_, i) => <span key={`blank-${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const key = dayKey(new Date(year, index, i + 1));
          const count = onDay(key).length;
          return (
            <button key={key} onClick={() => setSelected(key)} aria-pressed={key === selected}
              aria-label={`${key}, ${count} workouts`}
              style={{ ...button, padding: '10px 0', borderColor: key === selected ? 'var(--red)' : '#303030' }}>
              {i + 1}
              <div style={{ color: 'var(--red)', height: 14, fontSize: 12 }}>{'•'.repeat(Math.min(count, 3))}</div>
            </button>
          );
        })}
      </div>

      <h2 style={{ marginTop: 28 }}>{new Date(`${selected}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <form style={{ ...row, marginBottom: 16 }} onSubmit={schedule}>
        <input style={{ ...input, flex: '1 1 180px' }} name="title" placeholder="Workout name" aria-label="Workout name" minLength={2} maxLength={120} required />
        <select style={input} name="category" aria-label="Category">
          {['Strength', 'Cardio', 'Mobility', 'Recovery'].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input style={{ ...input, width: 90 }} name="duration" type="number" min="5" max="300" defaultValue="45" aria-label="Minutes" required />
        <input style={input} name="time" type="time" defaultValue="18:00" aria-label="Time" required />
        <button className="primary-button" disabled={busy}>Schedule</button>
      </form>
      {onDay(selected).length ? onDay(selected).map(renderWorkout) : <p style={{ color: '#888' }}>Nothing scheduled for this day.</p>}

      {unscheduled.length > 0 && (
        <>
          <h2 style={{ marginTop: 28 }}>Not scheduled yet</h2>
          {unscheduled.map(renderWorkout)}
        </>
      )}
    </main>
  );
}
