import { body, dayParam, json, withUser } from '@/lib/api';
import { dayTotals } from '@/lib/nutrition';
import { entrySchema } from '@/lib/schemas';
import { FoodEntry } from '@/models';

export const GET = withUser(async ({ userId, query }) => {
  const day = dayParam(query);
  const entries = await FoodEntry.find({ userId, day }).sort('date').lean();
  return { day, entries, totals: dayTotals(entries) };
});
export const POST = withUser(async ({ req, userId }) => {
  const data = await body(req, entrySchema);
  return json(await FoodEntry.create({ ...data, userId, date: data.date ?? new Date() }), 201);
});
