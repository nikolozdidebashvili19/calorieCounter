import { body, dayParam, found, json, withUser } from '@/lib/api';
import { weekStart } from '@/lib/dates';
import { MEALS } from '@/lib/nutrition';
import { getPlan, putMeal } from '@/lib/plan';
import { day, objectId } from '@/lib/schemas';
import { Recipe } from '@/models';
import { z } from 'zod';

export const GET = withUser(({ userId, query }) => getPlan(userId, weekStart(dayParam(query, 'week'))));
/** Put a saved recipe into a slot, replacing what was planned there. */
export const POST = withUser(async ({ req, userId }) => {
  const d = await body(req, z.object({ day, mealType: z.enum(MEALS), recipeId: objectId }));
  found(await Recipe.exists({ _id: d.recipeId, userId }));
  await putMeal(userId, d);
  return json(await getPlan(userId, weekStart(d.day)), 201);
});
