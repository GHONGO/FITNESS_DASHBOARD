import { z } from 'zod';

export const workoutSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.enum(['Strength', 'Cardio', 'Mobility', 'Recovery']).default('Strength'),
  durationMinutes: z.coerce.number().int().min(5).max(300).default(45),
  scheduledFor: z.string().datetime().optional().nullable(),
});

export const mealSchema = z.object({
  name: z.string().trim().min(2).max(120),
  mealType: z.enum(['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Custom']).default('Custom'),
  calories: z.coerce.number().int().min(0).max(5000).default(0),
  proteinGrams: z.coerce.number().int().min(0).max(500).default(0),
});

export const forumPostSchema = z.object({
  body: z.string().trim().min(2).max(4000),
  topicId: z.string().uuid().optional().nullable(),
  mediaAssetId: z.string().uuid().optional().nullable(),
});

export const blogPostSchema = z.object({
  title: z.string().trim().min(3).max(180),
  excerpt: z.string().trim().max(400).optional(),
  body: z.string().trim().min(10).max(30000),
  status: z.enum(['draft', 'published']).default('draft'),
  coverMediaId: z.string().uuid().optional().nullable(),
});

export const uploadSchema = z.object({
  bucket: z.enum(['forum-media', 'blog-media', 'avatars']),
  fileName: z.string().trim().min(1).max(180),
  contentType: z.string().regex(/^image\/(jpeg|png|webp|gif)$/),
  size: z.number().int().min(1).max(10 * 1024 * 1024),
});

export const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  goal: z.string().trim().max(200),
  weeklyGoal: z.number().int().min(1).max(14).nullable(),
  avatarAssetId: z.string().uuid().nullable(),
});

const optionalNumber = (min, max) => z.number().int().min(min).max(max).nullable();

export const exerciseSchema = z.object({
  workoutId: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  sets: optionalNumber(1, 100),
  reps: optionalNumber(1, 1000),
  weightKg: z.number().min(0).max(99999).nullable(),
});

export const rescheduleSchema = z.object({
  workoutId: z.string().uuid(),
  scheduledFor: z.string().datetime().nullable(),
});

export const idSchema = z.string().uuid();
