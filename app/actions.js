'use server';

import { revalidatePath } from 'next/cache';
import { ZodError } from 'zod';
import { createClient } from '../lib/supabase/server';
import { consumeRateLimit } from '../lib/rate-limit';
import { captureServerError } from '../lib/observability';
import { getMediaUrl } from '../lib/media';
import { captureServerEvent } from '../lib/posthog-server';
import { logWarn } from '../lib/posthog-logger';
import {
  blogPostSchema,
  forumPostSchema,
  mealSchema,
  workoutSchema,
  profileSchema,
  exerciseSchema,
  rescheduleSchema,
  idSchema,
} from '../lib/validation';

// Next.js hides thrown messages in production, so actions return them instead.
// Every action resolves to { data } or { error }.
class UserError extends Error {}

const FIELD_HELP = {
  title: 'The title is too short or too long.',
  body: 'The text is too short or too long.',
  excerpt: 'The summary can be at most 400 characters.',
  name: 'The name must be 1 to 120 characters (meals need at least 2).',
  calories: 'Calories must be a whole number from 0 to 5000.',
  proteinGrams: 'Protein must be a whole number from 0 to 500.',
  durationMinutes: 'Duration must be 5 to 300 minutes.',
  displayName: 'Your name must be 2 to 60 characters.',
  goal: 'Your goal can be at most 200 characters.',
  weeklyGoal: 'Choose 1 to 14 workouts per week.',
  sets: 'Sets must be a whole number from 1 to 100.',
  reps: 'Reps must be a whole number from 1 to 1000.',
  weightKg: 'Weight must be 0 or more.',
  scheduledFor: 'Choose a valid date and time.',
};

async function run(name, work) {
  try {
    return { data: (await work()) ?? null };
  } catch (error) {
    if (error instanceof UserError) return { error: error.message };
    if (error instanceof ZodError) {
      const field = error.issues[0]?.path[0];
      return { error: FIELD_HELP[field] || 'Please check what you entered.' };
    }
    // Keep database details out of the browser, but record them.
    captureServerError(error, { action: name });
    return { error: 'Something went wrong. Please try again.' };
  }
}

async function requireUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new UserError('Please sign in again.');
  return { supabase, user };
}

async function enforceMutationLimit(userId, action) {
  const result = await consumeRateLimit(`mutation:${action}:${userId}`, 30, 60);
  if (!result.allowed) {
    logWarn('Mutation rate limit reached', { action });
    throw new UserError('Too many requests. Please try again shortly.');
  }
}

function refreshTraining() {
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/training');
}

export async function createWorkout(input) {
  return run('createWorkout', async () => {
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
    if (error) throw error;
    await captureServerEvent(user.id, 'workout_created', {
      category: parsed.category,
      duration_minutes: parsed.durationMinutes,
    });
    refreshTraining();
    return data;
  });
}

export async function toggleWorkout(workoutId) {
  return run('toggleWorkout', async () => {
    const { supabase, user } = await requireUser();
    await enforceMutationLimit(user.id, 'workout-toggle');
    const { data: current, error: readError } = await supabase
      .from('workout_sessions')
      .select('completed_at')
      .eq('id', workoutId)
      .eq('user_id', user.id)
      .single();
    if (readError) throw readError;
    const { error } = await supabase
      .from('workout_sessions')
      .update({ completed_at: current.completed_at ? null : new Date().toISOString() })
      .eq('id', workoutId)
      .eq('user_id', user.id);
    if (error) throw error;
    await captureServerEvent(user.id, current.completed_at ? 'workout_reopened' : 'workout_completed', {
      workout_id: workoutId,
    });
    refreshTraining();
  });
}

export async function createMeal(input) {
  return run('createMeal', async () => {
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
    if (error) throw error;
    await captureServerEvent(user.id, 'meal_logged', {
      meal_type: parsed.mealType,
    });
    revalidatePath('/dashboard');
    return data;
  });
}

export async function createForumPost(input) {
  return run('createForumPost', async () => {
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
    if (error) throw error;
    await captureServerEvent(user.id, 'forum_post_created', {
      has_media: Boolean(parsed.mediaAssetId),
      body_length: parsed.body.length,
    });
    revalidatePath('/dashboard');
    return data;
  });
}

export async function createBlogPost(input) {
  return run('createBlogPost', async () => {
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
    if (error) throw error;
    await captureServerEvent(user.id, 'blog_post_published', {
      status: parsed.status,
      has_cover: Boolean(parsed.coverMediaId),
      body_length: parsed.body.length,
    });
    revalidatePath('/dashboard');
    return data;
  });
}

export async function markMediaReady(mediaAssetId) {
  return run('markMediaReady', async () => {
    const { supabase, user } = await requireUser();
    const { error } = await supabase
      .from('media_assets')
      .update({ status: 'ready' })
      .eq('id', mediaAssetId)
      .eq('owner_id', user.id);
    if (error) throw error;
    revalidatePath('/dashboard');
  });
}

export async function updateProfile(input) {
  return run('updateProfile', async () => {
    const values = profileSchema.parse(input);
    const { supabase, user } = await requireUser();

    const changes = {
      display_name: values.displayName,
      goal: values.goal || null,
      weekly_goal: values.weeklyGoal,
    };

    if (values.avatarAssetId) {
      // Build the address here, from a file this user owns.
      const { data: asset, error } = await supabase
        .from('media_assets')
        .select('storage_bucket, object_path')
        .eq('id', values.avatarAssetId)
        .eq('owner_id', user.id)
        .eq('storage_bucket', 'avatars')
        .single();
      if (error) throw error;
      changes.avatar_url = getMediaUrl(asset);
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(changes)
      .eq('id', user.id)
      .select('display_name, avatar_url')
      .single();
    if (error) throw error;

    revalidatePath('/dashboard');
    revalidatePath('/blog');
    return data;
  });
}

export async function rescheduleWorkout(input) {
  return run('rescheduleWorkout', async () => {
    const values = rescheduleSchema.parse(input);
    const { supabase, user } = await requireUser();
    await enforceMutationLimit(user.id, 'workout');
    const { error } = await supabase
      .from('workout_sessions')
      .update({ scheduled_for: values.scheduledFor })
      .eq('id', values.workoutId)
      .eq('user_id', user.id)
      .select('id')
      .single();
    if (error) throw error;
    refreshTraining();
  });
}

export async function deleteWorkout(workoutId) {
  return run('deleteWorkout', async () => {
    const id = idSchema.parse(workoutId);
    const { supabase, user } = await requireUser();
    await enforceMutationLimit(user.id, 'workout');
    const { error } = await supabase
      .from('workout_sessions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) throw error;
    refreshTraining();
  });
}

export async function addExercise(input) {
  return run('addExercise', async () => {
    const values = exerciseSchema.parse(input);
    const { supabase, user } = await requireUser();
    await enforceMutationLimit(user.id, 'exercise');
    // Database rules only allow this on the user's own workout.
    const { data, error } = await supabase
      .from('workout_exercises')
      .insert({
        workout_session_id: values.workoutId,
        exercise_name: values.name,
        sets: values.sets,
        reps: values.reps,
        weight_kg: values.weightKg,
        order_index: Math.floor(Date.now() / 1000),
      })
      .select()
      .single();
    if (error) throw error;
    refreshTraining();
    return data;
  });
}

export async function deleteExercise(exerciseId) {
  return run('deleteExercise', async () => {
    const id = idSchema.parse(exerciseId);
    const { supabase, user } = await requireUser();
    await enforceMutationLimit(user.id, 'exercise');
    const { error } = await supabase.from('workout_exercises').delete().eq('id', id);
    if (error) throw error;
    refreshTraining();
  });
}
