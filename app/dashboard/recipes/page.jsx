import { redirect } from 'next/navigation';
import RecipeBook from '../../../components/RecipeBook';
import { createClient } from '../../../lib/supabase/server';

export const metadata = { title: 'Recipes' };

export default async function RecipesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data, error } = await supabase
    .from('recipes')
    .select('*, recipe_ingredients(*), recipe_steps(*)')
    .or(`status.eq.published,author_id.eq.${user.id}`)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;

  return <RecipeBook recipes={data} userId={user.id} />;
}
