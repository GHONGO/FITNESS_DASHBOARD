import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mealSchema, profileSchema, uploadSchema, workoutSchema } from '../lib/validation.js';
import { getServerAppOrigin } from '../lib/app-url.js';

test('workouts need a sensible title and duration', () => {
  assert.equal(workoutSchema.safeParse({ title: 'Leg day', durationMinutes: 45 }).success, true);
  assert.equal(workoutSchema.safeParse({ title: 'x' }).success, false);
  assert.equal(workoutSchema.safeParse({ title: 'Leg day', durationMinutes: 900 }).success, false);
});

test('meals reject negative or huge numbers', () => {
  assert.equal(mealSchema.safeParse({ name: 'Ugali', calories: -1 }).success, false);
  assert.equal(mealSchema.safeParse({ name: 'Ugali', calories: 9000 }).success, false);
});

test('uploads are limited to images under 10 MB', () => {
  const file = { bucket: 'avatars', fileName: 'me.png', contentType: 'image/png', size: 1000 };
  assert.equal(uploadSchema.safeParse(file).success, true);
  assert.equal(uploadSchema.safeParse({ ...file, contentType: 'text/html' }).success, false);
  assert.equal(uploadSchema.safeParse({ ...file, size: 11 * 1024 * 1024 }).success, false);
});

test('weekly goal is optional but bounded', () => {
  const profile = { displayName: 'Asha', goal: '', weeklyGoal: null, avatarAssetId: null };
  assert.equal(profileSchema.safeParse(profile).success, true);
  assert.equal(profileSchema.safeParse({ ...profile, weeklyGoal: 50 }).success, false);
});

test('sign-in returns to the site that received the request', () => {
  const request = { url: 'https://preview.example.com/auth/callback?code=1' };
  assert.equal(getServerAppOrigin(request), 'https://preview.example.com');
});
