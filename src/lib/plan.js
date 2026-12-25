import 'server-only';
import { FridgeInventory, MealPlan, Recipe } from '@/models';
import { weekStart } from './dates';
import { missingIngredients } from './grocery';

export async function getPlan(userId, week) {
  const plan = await MealPlan.findOne({ userId, weekStarting: week }).populate('meals.recipeId').lean();
  return { weekStarting: week, meals: (plan?.meals ?? []).filter((m) => m.recipeId).map(({ recipeId, ...m }) => ({ ...m, recipe: recipeId })) };
}
async function ensure(userId, week) {
  const upsert = () => MealPlan.updateOne({ userId, weekStarting: week }, { $setOnInsert: { meals: [] } }, { upsert: true });
  await upsert().catch((e) => { if (e.code !== 11000) throw e; });
}
/** Eaten meals are history: they stay, and a new meal is added beside them. */
export async function putMeal(userId, { day, mealType, recipeId }) {
  const week = weekStart(day);
  await ensure(userId, week);
  const where = { userId, weekStarting: week };
  const old = await MealPlan.findOneAndUpdate(where, { $pull: { meals: { day, mealType, status: { $ne: 'eaten' } } } });
  await MealPlan.updateOne(where, { $push: { meals: { day, mealType, recipeId } } });
  await dropOrphans(userId, old.meals.filter((m) => m.day === day && m.mealType === mealType).map((m) => m.recipeId));
}
/** Removes generated recipes that were never saved and are no longer planned. */
export async function dropOrphans(userId, ids) {
  for (const id of ids) if (!(await MealPlan.exists({ userId, 'meals.recipeId': id }))) await Recipe.deleteOne({ _id: id, userId, saved: false });
}
export async function availableNames(userId) {
  const fridge = await FridgeInventory.findOne({ userId }).lean();
  return fridge?.ingredients.filter((i) => i.confirmed).flatMap((i) => [i.name, i.englishName]).filter(Boolean) ?? [];
}
export const missingForMeals = (meals, have) => meals.filter((m) => m.status === 'planned').flatMap((m) => missingIngredients(m.recipe.ingredients, have).map((i) => ({ name: i.name, englishName: i.englishName, quantity: i.quantity, source: `plan:${m._id}` })));
