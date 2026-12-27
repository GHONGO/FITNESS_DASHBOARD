'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '../lib/supabase/server';
import { consumeRateLimit } from '../lib/rate-limit';
import {
  blogPostSchema,
  forumPostSchema,
  mealSchema,
  workoutSchema,
} from '../lib/validation';

async function requireUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Authentication required');
  return { supabase, user };
}

async function enforceMutationLimit(userId, action) {
  const result = await consumeRateLimit(`mutation:${action}:${userId}`, 30, 60);
  if (!result.allowed) throw new Error('Too many requests. Please try again shortly.');
}

export async function createWorkout(input) {
  const { supabase, user } = await requireUser();
  await enforceMutationLimit(user.id, 'workout');
  const parsed = workoutSchema.parse(input);
  const { data, error } = await supabase
    .from('workout_sessions')
    .insert({
      user_id: user.id,
      title: parsed.title,
      category: parsed.category,
      duration_minutes: parsed.durationMinutes,
      scheduled_for: parsed.scheduledFor,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  return data;
}

export async function toggleWorkout(workoutId) {
  const { supabase, user } = await requireUser();
  await enforceMutationLimit(user.id, 'workout-toggle');
  const { data: current, error: readError } = await supabase
    .from('workout_sessions')
    .select('completed_at')
    .eq('id', workoutId)
    .eq('user_id', user.id)
    .single();
  if (readError) throw new Error(readError.message);
  const { error } = await supabase
    .from('workout_sessions')
    .update({ completed_at: current.completed_at ? null : new Date().toISOString() })
    .eq('id', workoutId)
    .eq('user_id', user.id);
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
}

export async function createMeal(input) {
  const { supabase, user } = await requireUser();
  await enforceMutationLimit(user.id, 'meal');
  const parsed = mealSchema.parse(input);
  const { data, error } = await supabase
    .from('meal_logs')
    .insert({
      user_id: user.id,
      name: parsed.name,
      meal_type: parsed.mealType,
      calories: parsed.calories,
      protein_grams: parsed.proteinGrams,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  return data;
}

export async function createForumPost(input) {
  const { supabase, user } = await requireUser();
  await enforceMutationLimit(user.id, 'forum');
  const parsed = forumPostSchema.parse(input);
  const { data, error } = await supabase
    .from('forum_posts')
    .insert({
      author_id: user.id,
      body: parsed.body,
      topic_id: parsed.topicId,
      media_asset_id: parsed.mediaAssetId,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  return data;
}

export async function createBlogPost(input) {
  const { supabase, user } = await requireUser();
  await enforceMutationLimit(user.id, 'blog');
  const parsed = blogPostSchema.parse(input);
  const slug = parsed.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
  const { data, error } = await supabase
    .from('blog_posts')
    .insert({
      author_id: user.id,
      title: parsed.title,
      slug: `${slug}-${Date.now().toString(36)}`,
      excerpt: parsed.excerpt,
      body: parsed.body,
      status: parsed.status,
      published_at: parsed.status === 'published' ? new Date().toISOString() : null,
      cover_media_id: parsed.coverMediaId,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  return data;
}

export async function markMediaReady(mediaAssetId) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from('media_assets')
    .update({ status: 'ready' })
    .eq('id', mediaAssetId)
    .eq('owner_id', user.id);
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
}
