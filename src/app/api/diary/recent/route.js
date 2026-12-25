import { withUser } from '@/lib/api';
import { FoodEntry } from '@/models';

/** Distinct recent meals, for one-tap logging. */
export const GET = withUser(async ({ userId }) => {
  const entries = await FoodEntry.find({ userId }).sort('-createdAt').limit(80).lean();
  const seen = new Set();
  return entries.filter((e) => { const k = e.mealName.toLowerCase(); return !seen.has(k) && seen.add(k); }).slice(0, 12);
});
