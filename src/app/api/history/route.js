import { dayParam, HttpError, withUser } from '@/lib/api';
import { daysFrom, utc } from '@/lib/dates';
import { average, sum } from '@/lib/nutrition';
import { FoodEntry, WaterEntry } from '@/models';

export const GET = withUser(async ({ userId, query }) => {
  const from = dayParam(query, 'from'); const to = dayParam(query, 'to');
  const n = (utc(to) - utc(from)) / 86_400_000 + 1;
  if (n < 1 || n > 92) throw new HttpError(400, 'Choose a range of up to three months.');
  const range = { userId, day: { $gte: from, $lte: to } };
  const [entries, water] = await Promise.all([FoodEntry.find(range).select('day items mealName mealType').lean(), WaterEntry.find(range).select('day amountMl').lean()]);
  const days = daysFrom(from, n).map((day) => {
    const own = entries.filter((e) => e.day === day);
    return { day, meals: own.length, ...sum(own.flatMap((e) => e.items)), waterMl: water.filter((w) => w.day === day).reduce((s, w) => s + w.amountMl, 0) };
  });
  return { days, averageCalories: average(days.filter((d) => d.meals).map((d) => d.calories)), averageWaterMl: average(days.filter((d) => d.waterMl).map((d) => d.waterMl)) };
});
