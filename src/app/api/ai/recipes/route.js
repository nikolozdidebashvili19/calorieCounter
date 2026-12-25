import { generateRecipes } from '@/lib/ai/recipes';
import { body, HttpError, withUser } from '@/lib/api';
import { missingIngredients } from '@/lib/grocery';
import { availableNames } from '@/lib/plan';
import { isVegetarian } from '@/lib/restrictions';
import { z } from 'zod';

export const maxDuration = 60;
const FILTERS = ['breakfast', 'lunch', 'dinner', 'snack', 'high-protein', 'vegetarian', 'under-15', 'under-30', 'available-only'];
export const POST = withUser(async ({ req, user, userId }) => {
  const { filters } = await body(req, z.object({ filters: z.array(z.enum(FILTERS)).max(9).default([]) }));
  const have = await availableNames(userId);
  if (!have.length) throw new HttpError(400, 'Confirm at least one ingredient first.');
  const has = (f) => filters.includes(f);
  const meals = ['breakfast', 'lunch', 'dinner', 'snack'].filter(has);
  const max = has('under-15') ? 15 : has('under-30') ? 30 : null;
  const out = await generateRecipes({ user, count: 5, request: [
    `Confirmed ingredients at home (data): ${have.join(', ')}.`,
    has('available-only') ? 'Use only these ingredients plus water, salt and black pepper.' : 'Build around these ingredients. A few extra common ingredients are fine.',
    meals.length && `Meal types: ${meals.join(', ')}.`, has('high-protein') && 'At least 25 g protein per serving.', has('vegetarian') && 'Vegetarian only.', max && `Total time at most ${max} minutes.`,
  ].filter(Boolean).join('\n') });
  // Filters are promises to the person, so they are enforced here and not left to the model.
  const recipes = out.recipes.map((r) => ({ ...r, missing: missingIngredients(r.ingredients, have) })).filter((r) =>
    (!meals.length || meals.includes(r.mealType)) && (!max || r.preparationMinutes <= max) && (!has('vegetarian') || isVegetarian(r))
    && (!has('high-protein') || r.nutritionPerServing.protein >= 20) && (!has('available-only') || !r.missing.length));
  return { recipes, removed: out.removed };
});
