import { body, found, withUser } from '@/lib/api';
import { missingIngredients } from '@/lib/grocery';
import { buildRecipe } from '@/lib/recipes';
import { recipeConflicts } from '@/lib/restrictions';
import { recipeSchema } from '@/lib/schemas';
import { FridgeInventory, MealPlan, Recipe } from '@/models';
import { z } from 'zod';

export const GET = withUser(async ({ user, userId, params }) => {
  const recipe = found(await Recipe.findOne({ _id: params.id, userId }).lean());
  const fridge = await FridgeInventory.findOne({ userId }).lean();
  const have = fridge?.ingredients.filter((i) => i.confirmed).flatMap((i) => [i.name, i.englishName]).filter(Boolean) ?? [];
  return { ...recipe, missing: missingIngredients(recipe.ingredients, have), conflicts: recipeConflicts(recipe, user.preferences) };
});
export const PATCH = withUser(async ({ req, userId, params }) => {
  const data = await body(req, z.union([recipeSchema, z.strictObject({ isFavorite: z.boolean().optional(), saved: z.boolean().optional() })]));
  const set = data.ingredients ? { ...buildRecipe(data), saved: true } : { ...data, ...(data.isFavorite && { saved: true }) };
  return found(await Recipe.findOneAndUpdate({ _id: params.id, userId }, { $set: set }, { returnDocument: 'after' }));
});
export const DELETE = withUser(async ({ userId, params }) => {
  // A planned recipe only leaves the library, so the week it is planned in keeps working.
  if (await MealPlan.exists({ userId, 'meals.recipeId': params.id })) found(await Recipe.findOneAndUpdate({ _id: params.id, userId }, { saved: false, isFavorite: false }));
  else found(await Recipe.findOneAndDelete({ _id: params.id, userId }));
});
