import { z } from 'zod';
import { CATEGORIES } from './grocery';
import { isDay } from './dates';
import { MAX_GOAL, MEALS } from './nutrition';

const text = (max = 120) => z.string().trim().min(1, 'This field is required').max(max);
const num = (min, max) => z.coerce.number().min(min).max(max);
export const day = z.string().refine(isDay, 'Enter a valid date');
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const list = z.array(text(60)).max(40);
const imageUrl = z.string().regex(/^\/api\/images\/[a-f\d]{24}$/i).nullish();

export const nutritionFields = { calories: num(0, 10_000), protein: num(0, 1000), carbohydrates: num(0, 1500), fat: num(0, 1000), fiber: num(0, 500).default(0) };
export const nutritionSchema = z.object(nutritionFields);

export const credentialsSchema = z.object({ email: z.string().trim().toLowerCase().pipe(z.email().max(200)), password: z.string().min(1).max(72) });
export const registerSchema = z.object({
  name: text(60),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address').max(200)),
  password: z.string().min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters').refine((p) => new TextEncoder().encode(p).length <= 72, 'Password is too long'),
  consent: z.literal(true, 'Please agree so we can store your data'),
});

const reminder = z.object({ enabled: z.boolean(), times: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).max(12) });
export const preferencesSchema = z.object({
  language: text(40),
  unitSystem: z.enum(['metric', 'imperial']),
  goals: list,
  dietaryPreferences: z.array(z.enum(['vegetarian', 'vegan', 'pescatarian', 'gluten-free', 'dairy-free'])),
  customDiet: z.string().trim().max(200),
  allergies: list,
  avoidFoods: list,
  calorieGoal: num(1, MAX_GOAL).nullable(),
  macroGoals: z.object({ protein: num(1, 500).nullable(), carbohydrates: num(1, 1000).nullable(), fat: num(1, 400).nullable(), fiber: num(1, 150).nullable() }).partial(),
  waterGoalMl: num(250, 8000),
  preferredCupSizeMl: num(50, 2000),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'very']),
  trackWeight: z.boolean(),
  trackActivity: z.boolean(),
  notifications: z.object({ water: reminder, meals: reminder, summary: reminder, habits: reminder }).partial(),
}).partial();
export const meSchema = z.object({ name: text(60), dateOfBirth: day, consent: z.literal(true), onboarded: z.literal(true), preferences: preferencesSchema }).partial();
export const energySchema = z.object({ sex: z.enum(['female', 'male']), weightKg: num(30, 350), heightCm: num(120, 230), activity: z.enum(['sedentary', 'light', 'moderate', 'very']) });

export const foodItemSchema = z.object({ name: text(), quantityGrams: num(0, 5000), ...nutritionFields });
export const entrySchema = z.object({
  day, date: z.iso.datetime().optional(), mealType: z.enum(MEALS), mealName: text(), imageUrl,
  items: z.array(foodItemSchema).min(1, 'Add at least one food').max(40),
  source: z.enum(['manual', 'scan', 'barcode', 'restaurant', 'recipe', 'plan', 'saved']).default('manual'),
  estimated: z.boolean().default(false),
});
export const waterSchema = z.object({ day, amountMl: num(10, 3000) });
export const fridgeSchema = z.object({
  ingredients: z.array(z.object({ name: text(80), englishName: z.string().trim().max(80).optional(), quantity: z.string().trim().max(60).default(''), confirmed: z.boolean(), expirationDate: day.nullish() })).max(150),
  scanned: z.boolean().optional(),
});
export const ingredientSchema = z.object({ name: text(100), englishName: z.string().trim().max(100).optional(), grams: num(0, 10_000), quantity: z.string().trim().max(60).default(''), foodId: z.string().max(80).nullish(), per100g: nutritionSchema.nullish() });
export const recipeSchema = z.object({
  name: text(), englishName: z.string().trim().max(120).optional(), mealType: z.enum(MEALS).nullish(), difficulty: z.enum(['Easy', 'Medium', 'Hard']).default('Easy'),
  ingredients: z.array(ingredientSchema).min(1, 'Add at least one ingredient').max(50),
  instructions: z.array(text(800)).max(40).default([]),
  preparationMinutes: num(0, 1440).nullish(), servings: z.coerce.number().int().min(1).max(50), isFavorite: z.boolean().default(false),
  source: z.enum(['user', 'ai']).default('user'),
});
export const grocerySchema = z.object({ items: z.array(z.object({ name: text(80), englishName: z.string().trim().max(80).optional(), quantity: z.string().trim().max(60).default(''), category: z.enum(CATEGORIES).optional(), source: z.string().max(100).optional() })).min(1).max(150) });
export const groceryPatch = z.object({ name: text(80), quantity: z.string().trim().max(60), category: z.enum(CATEGORIES), purchased: z.boolean() }).partial();
export const activitySchema = z.object({ day, activityType: z.enum(['walking', 'running', 'cycling', 'gym', 'other']), label: z.string().trim().max(60).optional(), durationMinutes: num(1, 1440), distanceKm: num(0, 1000).nullish() });
export const weightSchema = z.object({ day, weightKg: num(20, 400) });
export const firstIssue = (error) => { const i = error.issues[0]; return i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message; };
