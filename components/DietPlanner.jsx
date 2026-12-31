'use client';

import Link from 'next/link';
import { addPlanMeal, createPlan, deletePlan, deletePlanMeal, logPlanMeal } from '../app/nutrition-actions';
import { buttonStyle, cardStyle, inputStyle, pageStyle, rowStyle } from '../lib/ui';
import { useAction } from '../lib/use-action';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Custom'];

export default function DietPlanner({ plans }) {
  const { act, busy, message } = useAction();

  async function submit(event, request) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (await act(() => request(data))) form.reset();
  }

  const newPlan = (data) =>
    createPlan({
      title: data.get('title'),
      dailyCalories: data.get('calories') === '' ? null : Number(data.get('calories')),
    });

  const newMeal = (planId) => (data) =>
    addPlanMeal({
      planId,
      name: data.get('name'),
      mealType: data.get('type'),
      day: data.get('day') === '' ? null : Number(data.get('day')),
      calories: Number(data.get('calories')),
      protein: Number(data.get('protein')),
    });

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard">← Back to dashboard</Link> · <Link href="/dashboard/recipes">Recipes</Link></p>
      <h1>Diet plans</h1>
      {message && <p role="status">{message}</p>}

      <form style={{ ...rowStyle, marginBottom: 20 }} onSubmit={(e) => submit(e, newPlan)}>
        <input style={{ ...inputStyle, flex: '1 1 200px' }} name="title" placeholder="Plan name" aria-label="Plan name" minLength={2} maxLength={120} required />
        <input style={{ ...inputStyle, width: 160 }} name="calories" type="number" min="0" max="10000" placeholder="Daily calories" aria-label="Daily calories" />
        <button className="primary-button" disabled={busy}>Create plan</button>
      </form>

      {plans.length === 0 && <p>No plans yet. Create your first one above.</p>}

      {plans.map((plan) => (
        <section key={plan.id} className="panel" style={cardStyle}>
          <div style={{ ...rowStyle, justifyContent: 'space-between' }}>
            <h2>{plan.title}{plan.daily_calories !== null ? ` · ${plan.daily_calories} kcal a day` : ''}</h2>
            <button style={buttonStyle} disabled={busy} onClick={() => window.confirm('Delete this plan and its meals?') && act(() => deletePlan(plan.id))}>Delete plan</button>
          </div>

          <ul style={{ paddingLeft: 18 }}>
            {[...plan.diet_plan_meals]
              .sort((a, b) => (a.day_of_week ?? -1) - (b.day_of_week ?? -1) || a.order_index - b.order_index)
              .map((meal) => (
                <li key={meal.id} style={{ marginBottom: 8 }}>
                  {meal.day_of_week === null ? 'Any day' : DAYS[meal.day_of_week]} · {meal.meal_type}: {meal.meal_name} ({meal.calories} kcal, {meal.protein_grams}g protein){' '}
                  <button style={{ ...buttonStyle, padding: '3px 8px' }} disabled={busy} onClick={() => act(() => logPlanMeal(meal.id), 'Added to today’s meals.')}>Log today</button>{' '}
                  <button style={{ ...buttonStyle, padding: '3px 8px' }} disabled={busy} aria-label={`Remove ${meal.meal_name}`} onClick={() => act(() => deletePlanMeal(meal.id))}>×</button>
                </li>
              ))}
          </ul>

          <form style={rowStyle} onSubmit={(e) => submit(e, newMeal(plan.id))}>
            <input style={{ ...inputStyle, flex: '1 1 160px' }} name="name" placeholder="Meal" aria-label="Meal name" minLength={2} maxLength={120} required />
            <select style={inputStyle} name="day" aria-label="Day">
              <option value="">Any day</option>
              {DAYS.map((day, i) => <option key={day} value={i}>{day}</option>)}
            </select>
            <select style={inputStyle} name="type" aria-label="Meal type">
              {TYPES.map((type) => <option key={type}>{type}</option>)}
            </select>
            <input style={{ ...inputStyle, width: 90 }} name="calories" type="number" min="0" max="5000" placeholder="kcal" aria-label="Calories" required />
            <input style={{ ...inputStyle, width: 110 }} name="protein" type="number" min="0" max="500" placeholder="Protein g" aria-label="Protein in grams" required />
            <button style={buttonStyle} disabled={busy}>Add meal</button>
          </form>
        </section>
      ))}
    </main>
  );
}
