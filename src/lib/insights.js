import 'server-only';
import { FoodEntry, HabitEntry, MealPlan, WaterEntry } from '@/models';
import { daysFrom, weekStart } from './dates';
import { average, sum } from './nutrition';

const top = (names, n = 5) => [...names.reduce((m, x) => { const k = x.trim().toLowerCase(); const v = m.get(k) ?? { name: x.trim(), count: 0 }; v.count++; return m.set(k, v); }, new Map()).values()].sort((a, b) => b.count - a.count).slice(0, n);

export async function weeklyInsights(user, week, today) {
  const start = weekStart(week);
  const days = daysFrom(start, 7);
  const range = { userId: user._id, day: { $gte: start, $lte: days[6] } };
  const [entries, water, habits, plans] = await Promise.all([
    FoodEntry.find(range).lean(), WaterEntry.find(range).lean(), HabitEntry.find({ ...range, completed: true }).lean(),
    MealPlan.find({ userId: user._id, weekStarting: start }).populate('meals.recipeId', 'name').lean(),
  ]);
  const perDay = days.map((day) => { const own = entries.filter((e) => e.day === day); return { day, meals: own.length, ...sum(own.flatMap((e) => e.items)), waterMl: water.filter((w) => w.day === day).reduce((s, w) => s + w.amountMl, 0) }; });
  const logged = perDay.filter((d) => d.meals);
  const watered = perDay.filter((d) => d.waterMl);
  const enabled = user.habits.filter((h) => h.enabled);
  const elapsed = days.filter((d) => d <= today).length;
  return {
    weekStart: start, days: perDay, mealsLogged: entries.length, daysLogged: logged.length,
    averageCalories: average(logged.map((d) => d.calories)), averageProtein: average(logged.map((d) => d.protein)), averageWaterMl: average(watered.map((d) => d.waterMl)),
    frequentFoods: top(entries.flatMap((e) => e.items.map((i) => i.name))),
    frequentRecipes: top([...plans.flatMap((p) => p.meals.filter((m) => m.status !== 'planned' && m.recipeId).map((m) => m.recipeId.name)), ...entries.filter((e) => e.source === 'recipe').map((e) => e.mealName)]),
    hydration: { daysTracked: watered.length, daysReached: perDay.filter((d) => d.waterMl >= user.preferences.waterGoalMl).length },
    habits: enabled.map((h) => ({ name: h.name, days: habits.filter((e) => e.habitId === h.id).length })),
    habitCompletion: enabled.length && elapsed ? Math.round((habits.filter((e) => enabled.some((h) => h.id === e.habitId)).length / (enabled.length * elapsed)) * 100) : null,
  };
}
