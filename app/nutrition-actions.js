'use server';

import { revalidatePath } from 'next/cache';
import { requireUser, run, UserError } from '../lib/action-helpers';
import { idSchema, planMealSchema, planSchema, recipeSchema } from '../lib/nutrition-validation';

const PLANS = '/dashboard/nutrition';
const RECIPES = '/dashboard/recipes';

export async function createPlan(input) {
  return run('createPlan', async () => {
    const values = planSchema.parse(input);
    const { supabase, user } = await requireUser('diet');
    const { error } = await supabase.from('diet_plans').insert({
      user_id: user.id,
      title: values.title,
      daily_calories: values.dailyCalories,
    });
    if (error) throw error;
    revalidatePath(PLANS);
  });
}

export async function deletePlan(planId) {
  return run('deletePlan', async () => {
    const id = idSchema.parse(planId);
    const { supabase, user } = await requireUser('diet');
    const { error } = await supabase.from('diet_plans').delete().eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    revalidatePath(PLANS);
  });
}

export async function addPlanMeal(input) {
  return run('addPlanMeal', async () => {
    const values = planMealSchema.parse(input);
    const { supabase } = await requireUser('diet');
    // Database rules only allow this on the user's own plan.
    const { error } = await supabase.from('diet_plan_meals').insert({
      diet_plan_id: values.planId,
      meal_name: values.name,
      meal_type: values.mealType,
      day_of_week: values.day,
      calories: values.calories,
      protein_grams: values.protein,
      order_index: Math.floor(Date.now() / 1000),
    });
    if (error) throw error;
    revalidatePath(PLANS);
  });
}

export async function deletePlanMeal(mealId) {
  return run('deletePlanMeal', async () => {
    const id = idSchema.parse(mealId);
    const { supabase } = await requireUser('diet');
    const { error } = await supabase.from('diet_plan_meals').delete().eq('id', id);
    if (error) throw error;
    revalidatePath(PLANS);
  });
}

// Copies a planned meal into today's meal log.
export async function logPlanMeal(mealId) {
  return run('logPlanMeal', async () => {
    const id = idSchema.parse(mealId);
    const { supabase, user } = await requireUser('meal');
    const { data: meal, error: readError } = await supabase
      .from('diet_plan_meals')
      .select('meal_name, meal_type, calories, protein_grams')
      .eq('id', id)
      .single();
    if (readError) throw new UserError('That meal no longer exists.');

    const { error } = await supabase.from('meal_logs').insert({
      user_id: user.id,
      name: meal.meal_name,
      meal_type: meal.meal_type,
      calories: meal.calories ?? 0,
      protein_grams: meal.protein_grams ?? 0,
    });
    if (error) throw error;
    revalidatePath('/dashboard');
  });
}

export async function createRecipe(input) {
  return run('createRecipe', async () => {
    const values = recipeSchema.parse(input);
    const { supabase, user } = await requireUser('recipe');
    const slug = values.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const { data: recipe, error } = await supabase
      .from('recipes')
      .insert({
        author_id: user.id,
        title: values.title,
        slug: `${slug}-${Date.now().toString(36)}`,
        description: values.description || null,
        prep_time_minutes: values.prepMinutes,
        servings: values.servings,
        status: values.share ? 'published' : 'draft',
      })
      .select('id')
      .single();
    if (error) throw error;

    const [ingredients, steps] = await Promise.all([
      supabase.from('recipe_ingredients').insert(
        values.ingredients.map((name, i) => ({ recipe_id: recipe.id, name, order_index: i }))
      ),
      supabase.from('recipe_steps').insert(
        values.steps.map((instruction, i) => ({ recipe_id: recipe.id, instruction, order_index: i }))
      ),
    ]);
    if (ingredients.error || steps.error) {
      // Do not leave half a recipe behind.
      await supabase.from('recipes').delete().eq('id', recipe.id);
      throw ingredients.error || steps.error;
    }
    revalidatePath(RECIPES);
  });
}

export async function deleteRecipe(recipeId) {
  return run('deleteRecipe', async () => {
    const id = idSchema.parse(recipeId);
    const { supabase, user } = await requireUser('recipe');
    const { error } = await supabase.from('recipes').delete().eq('id', id).eq('author_id', user.id);
    if (error) throw error;
    revalidatePath(RECIPES);
  });
}
