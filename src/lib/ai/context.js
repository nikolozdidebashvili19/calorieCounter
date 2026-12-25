import 'server-only';
import { FoodEntry, FridgeInventory, WaterEntry } from '@/models';
import { addDays, weekStart } from '@/lib/dates';
import { average, dayTotals, macroTargets, sum } from '@/lib/nutrition';
import { getPlan, missingForMeals } from '@/lib/plan';

/** Facts for the assistant. Totals are computed here so the model only has to repeat them. */
export async function assistantContext(user, today) {
  const userId = user._id;
  const tomorrow = addDays(today, 1);
  const since = addDays(today, -6);
  const [entries, water, fridge, thisWeek, nextWeek] = await Promise.all([
    FoodEntry.find({ userId, day: { $gte: since, $lte: today } }).sort('date').lean(), WaterEntry.find({ userId, day: { $gte: since, $lte: today } }).lean(),
    FridgeInventory.findOne({ userId }).lean(), getPlan(userId, weekStart(today)), getPlan(userId, weekStart(tomorrow)),
  ]);
  const p = user.preferences;
  const have = fridge?.ingredients.filter((i) => i.confirmed).flatMap((i) => [i.name, i.englishName]).filter(Boolean) ?? [];
  const planned = (day) => (weekStart(day) === thisWeek.weekStarting ? thisWeek : nextWeek).meals.filter((m) => m.day === day);
  const own = (day) => entries.filter((e) => e.day === day);
  const { byMeal: _b, ...todayTotals } = dayTotals(own(today));
  const logged = [...new Set(entries.map((e) => e.day))];
  const per = logged.map((d) => sum(own(d).flatMap((e) => e.items)));
  const ml = (d) => water.filter((w) => w.day === d).reduce((s, w) => s + w.amountMl, 0);
  return {
    today, goals: { calories: p.calorieGoal, waterMl: p.waterGoalMl, ...macroTargets(p) },
    todayDiary: own(today).map((e) => ({ meal: e.mealType, name: e.mealName, estimated: e.estimated, foods: e.items.map((i) => `${i.name} ${i.quantityGrams} g`), ...sum(e.items) })),
    todayTotals: { ...todayTotals, waterMl: ml(today), caloriesRemaining: p.calorieGoal ? Math.round(p.calorieGoal - todayTotals.calories) : null },
    last7Days: { daysLogged: logged.length, averageCalories: average(per.map((x) => x.calories)), averageProtein: average(per.map((x) => x.protein)), averageFiber: average(per.map((x) => x.fiber)), days: logged.map((d, i) => ({ day: d, calories: per[i].calories, protein: per[i].protein, waterMl: ml(d) })) },
    fridge: have, plannedToday: planned(today).map((m) => ({ meal: m.mealType, name: m.recipe.name, status: m.status })),
    plannedTomorrow: planned(tomorrow).map((m) => ({ meal: m.mealType, name: m.recipe.name })), missingForTomorrow: missingForMeals(planned(tomorrow), have).map((i) => `${i.name} ${i.quantity}`),
  };
}
