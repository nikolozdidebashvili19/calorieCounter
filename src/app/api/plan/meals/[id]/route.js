import { body, found, json, HttpError, withUser } from '@/lib/api';
import { weekStart } from '@/lib/dates';
import { MEALS } from '@/lib/nutrition';
import { dropOrphans } from '@/lib/plan';
import { recipeEntryItem } from '@/lib/recipes';
import { day } from '@/lib/schemas';
import { FoodEntry, MealPlan, Recipe } from '@/models';
import { z } from 'zod';

const load = async (userId, id) => { const plan = found(await MealPlan.findOne({ userId, 'meals._id': id })); return { plan, meal: plan.meals.id(id) }; };

/** Move a meal (swapping with whatever is there) or mark it prepared. */
export const PATCH = withUser(async ({ req, userId, params }) => {
  const d = await body(req, z.object({ day, mealType: z.enum(MEALS), status: z.enum(['planned', 'prepared']) }).partial());
  const { plan, meal } = await load(userId, params.id);
  if (meal.status === 'eaten') throw new HttpError(409, 'This meal is already in your diary.');
  if (d.day && weekStart(d.day) !== plan.weekStarting) throw new HttpError(400, 'Meals can be moved within the same week.');
  if (d.day || d.mealType) {
    const to = { day: d.day ?? meal.day, mealType: d.mealType ?? meal.mealType };
    const other = plan.meals.find((m) => m.day === to.day && m.mealType === to.mealType && m.status !== 'eaten' && m !== meal);
    if (other) { other.day = meal.day; other.mealType = meal.mealType; }
    meal.set(to);
  }
  if (d.status) meal.status = d.status;
  await plan.save();
});
/** "I ate this": the only way a planned meal reaches the diary. */
export const POST = withUser(async ({ req, userId, params }) => {
  const d = await body(req, z.object({ day, servings: z.coerce.number().min(0.25).max(10).default(1) }));
  const { plan, meal } = await load(userId, params.id);
  const recipe = found(await Recipe.findOne({ _id: meal.recipeId, userId }));
  // Claim the meal first so a double tap cannot log it twice.
  const claimed = await MealPlan.updateOne({ _id: plan._id, meals: { $elemMatch: { _id: meal._id, status: { $ne: 'eaten' } } } }, { $set: { 'meals.$.status': 'eaten' } });
  if (!claimed.modifiedCount) throw new HttpError(409, 'This meal is already in your diary.');
  try {
    const entry = await FoodEntry.create({ userId, day: d.day, date: new Date(), mealType: meal.mealType, mealName: recipe.name, items: [recipeEntryItem(recipe, d.servings)], source: 'plan', estimated: true });
    await MealPlan.updateOne({ _id: plan._id, 'meals._id': meal._id }, { $set: { 'meals.$.entryId': entry._id } });
    return json(entry, 201);
  } catch (e) {
    await MealPlan.updateOne({ _id: plan._id, 'meals._id': meal._id }, { $set: { 'meals.$.status': meal.status } });
    throw e;
  }
});
export const DELETE = withUser(async ({ userId, params }) => {
  const { plan, meal } = await load(userId, params.id);
  await MealPlan.updateOne({ _id: plan._id }, { $pull: { meals: { _id: meal._id } } });
  await dropOrphans(userId, [meal.recipeId]);
});
