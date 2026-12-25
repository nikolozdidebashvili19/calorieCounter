import { generateDay, outlineWeek } from '@/lib/ai/recipes';
import { body, HttpError, withUser } from '@/lib/api';
import { daysFrom, weekStart } from '@/lib/dates';
import { MEALS } from '@/lib/nutrition';
import { availableNames, getPlan, putMeal } from '@/lib/plan';
import { day } from '@/lib/schemas';
import { Recipe } from '@/models';
import { z } from 'zod';

export const maxDuration = 120;
const schema = z.object({
  week: day, from: day.optional(), day: day.optional(),
  mealTypes: z.array(z.enum(MEALS)).min(1, 'Choose at least one meal'),
  maxMinutes: z.coerce.number().int().min(5).max(240).nullish(), budget: z.enum(['low', 'medium', 'flexible']).nullish(),
  nutrition: z.array(z.enum(['high protein', 'high fiber', 'more vegetables', 'lower salt'])).max(4).default([]), useFridge: z.boolean().default(true), notes: z.string().trim().max(200).default(''),
});
/** A whole week, one day (`day`) or one meal (`day` plus a single meal type). */
export const POST = withUser(async ({ req, user, userId }) => {
  const d = await body(req, schema);
  const week = weekStart(d.day ?? d.week);
  const options = { ...d, available: d.useFridge ? await availableNames(userId) : [] };
  const current = await getPlan(userId, week);
  const avoid = current.meals.map((m) => m.recipe.englishName || m.recipe.name);
  const days = d.day ? [d.day] : daysFrom(week, 7).filter((x) => !d.from || x >= d.from);
  const outline = d.day ? {} : await outlineWeek({ user, days, slots: d.mealTypes, options });
  const results = await Promise.allSettled(days.map((x) => generateDay({ user, day: x, slots: d.mealTypes, options, dishes: outline[x], avoid: d.day ? avoid : [] })));
  let missed = 0;
  // Saved one after another because every slot lives in the same plan document.
  for (const [i, r] of results.entries()) for (const slot of d.mealTypes) {
    const recipe = r.status === 'fulfilled' && r.value[slot];
    if (!recipe) { missed++; continue; }
    const doc = await Recipe.create({ ...recipe, userId, saved: false });
    await putMeal(userId, { day: days[i], mealType: slot, recipeId: doc._id });
  }
  if (missed === days.length * d.mealTypes.length) throw results.find((r) => r.reason instanceof HttpError)?.reason ?? new HttpError(502, 'No meal fit your restrictions this time. Your plan is unchanged; try again.');
  return { ...(await getPlan(userId, week)), missed };
});
