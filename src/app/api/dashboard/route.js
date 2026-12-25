import { dayParam, withUser } from '@/lib/api';
import { addDays, weekStart } from '@/lib/dates';
import { presentUser } from '@/lib/me';
import { dayTotals } from '@/lib/nutrition';
import { FoodEntry, HabitEntry, WaterEntry } from '@/models';

export const GET = withUser(async ({ user, userId, query }) => {
  const day = dayParam(query);
  const [entries, water, habits] = await Promise.all([
    FoodEntry.find({ userId, day }).sort('date').lean(),
    WaterEntry.find({ userId, day }).sort('createdAt').lean(),
    HabitEntry.find({ userId, day, completed: true }).lean(),
  ]);
  const done = new Set(habits.map((h) => h.habitId));
  return {
    day, weekStart: weekStart(day), previous: addDays(day, -1), user: presentUser(user), entries, totals: dayTotals(entries),
    water: { totalMl: water.reduce((s, w) => s + w.amountMl, 0), entries: water },
    habits: user.habits.filter((h) => h.enabled).map((h) => ({ id: h.id, name: h.name, done: done.has(h.id) })),
  };
});
