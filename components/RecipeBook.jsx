'use client';

import Link from 'next/link';
import { createRecipe, deleteRecipe } from '../app/nutrition-actions';
import { buttonStyle, cardStyle, inputStyle, pageStyle, rowStyle } from '../lib/ui';
import { useAction } from '../lib/use-action';

const wide = { ...inputStyle, width: '100%', marginBottom: 8 };
const toLines = (value) => value.split('\n').map((line) => line.trim()).filter(Boolean);
const byOrder = (a, b) => a.order_index - b.order_index;

export default function RecipeBook({ recipes, userId }) {
  const { act, busy, message } = useAction();

  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const optional = (name) => (data.get(name) === '' ? null : Number(data.get(name)));
    const ok = await act(
      () =>
        createRecipe({
          title: data.get('title'),
          description: data.get('description'),
          prepMinutes: optional('prep'),
          servings: optional('servings'),
          ingredients: toLines(data.get('ingredients')),
          steps: toLines(data.get('steps')),
          share: data.get('share') === 'on',
        }),
      'Recipe saved.'
    );
    if (ok) form.reset();
  }

  return (
    <main style={pageStyle}>
      <p><Link href="/dashboard">← Back to dashboard</Link> · <Link href="/dashboard/nutrition">Diet plans</Link></p>
      <h1>Recipes</h1>

      <form className="panel" style={cardStyle} onSubmit={save}>
        <input style={wide} name="title" placeholder="Recipe name" aria-label="Recipe name" minLength={2} maxLength={120} required />
        <input style={wide} name="description" placeholder="Short description" aria-label="Description" maxLength={500} />
        <div style={{ ...rowStyle, marginBottom: 8 }}>
          <input style={{ ...inputStyle, width: 160 }} name="prep" type="number" min="0" max="1440" placeholder="Prep minutes" aria-label="Preparation minutes" />
          <input style={{ ...inputStyle, width: 120 }} name="servings" type="number" min="1" max="100" placeholder="Servings" aria-label="Servings" />
        </div>
        <textarea style={wide} name="ingredients" rows={5} placeholder="Ingredients, one per line" aria-label="Ingredients" required />
        <textarea style={wide} name="steps" rows={5} placeholder="Steps, one per line" aria-label="Steps" required />
        <label style={{ ...rowStyle, marginBottom: 10 }}>
          <input type="checkbox" name="share" /> Share with other members
        </label>
        <button className="primary-button" disabled={busy}>Save recipe</button>
        {message && <p role="status">{message}</p>}
      </form>

      {recipes.length === 0 && <p>No recipes yet.</p>}

      {recipes.map((recipe) => (
        <details key={recipe.id} className="panel" style={cardStyle}>
          <summary>
            <strong>{recipe.title}</strong>
            {recipe.status === 'published' ? ' · Shared' : ' · Private'}
          </summary>
          {recipe.description && <p>{recipe.description}</p>}
          <p style={{ color: '#888' }}>
            {recipe.prep_time_minutes !== null ? `${recipe.prep_time_minutes} min ` : ''}
            {recipe.servings !== null ? `· serves ${recipe.servings}` : ''}
          </p>
          <h3>Ingredients</h3>
          <ul>{[...recipe.recipe_ingredients].sort(byOrder).map((item) => <li key={item.id}>{item.name}</li>)}</ul>
          <h3>Steps</h3>
          <ol>{[...recipe.recipe_steps].sort(byOrder).map((item) => <li key={item.id}>{item.instruction}</li>)}</ol>
          {recipe.author_id === userId && (
            <button style={buttonStyle} disabled={busy} onClick={() => window.confirm('Delete this recipe?') && act(() => deleteRecipe(recipe.id))}>Delete recipe</button>
          )}
        </details>
      ))}
    </main>
  );
}
