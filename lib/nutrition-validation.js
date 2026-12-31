import { z } from 'zod';

const id = z.string().uuid();
const optionalInt = (min, max) => z.number().int().min(min).max(max).nullable();

export const idSchema = id;

export const planSchema = z.object({
  title: z.string().trim().min(2).max(120),
  dailyCalories: optionalInt(0, 10000),
});

export const planMealSchema = z.object({
  planId: id,
  name: z.string().trim().min(2).max(120),
  mealType: z.enum(['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Custom']),
  day: optionalInt(0, 6),
  calories: z.number().int().min(0).max(5000),
  protein: z.number().int().min(0).max(500),
});

const lines = (max) => z.array(z.string().trim().min(1).max(max)).min(1).max(60);

export const recipeSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500),
  prepMinutes: optionalInt(0, 1440),
  servings: optionalInt(1, 100),
  ingredients: lines(200),
  steps: lines(1000),
  share: z.boolean(),
});
