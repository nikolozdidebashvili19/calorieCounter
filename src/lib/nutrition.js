// Every number the app totals is computed here, never by the AI model.
export const NUTRIENTS = ['calories', 'protein', 'carbohydrates', 'fat', 'fiber'];
export const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'];
export const MEAL_LABEL = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snacks' };
export const round1 = (n) => Math.round((n + Number.EPSILON) * 10) / 10;

export const zero = () => ({ calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 });
export function sum(items) {
  const total = zero();
  for (const it of items) for (const k of NUTRIENTS) total[k] += Number(it?.[k]) || 0;
  for (const k of NUTRIENTS) total[k] = round1(total[k]);
  return total;
}
export const scale = (item, factor) => Object.fromEntries(NUTRIENTS.map((k) => [k, round1((Number(item?.[k]) || 0) * factor)]));
export const forGrams = (per100, grams) => scale(per100, grams / 100);

export function dayTotals(entries) {
  const byMeal = Object.fromEntries(MEALS.map((m) => [m, sum(entries.filter((e) => e.mealType === m).flatMap((e) => e.items)).calories]));
  return { ...sum(entries.flatMap((e) => e.items)), byMeal };
}
/** Mean over the days that have data; unlogged days are unknown, not zero. */
export const average = (values) => (values.length ? round1(values.reduce((a, b) => a + b, 0) / values.length) : null);
export const percent = (value, goal) => (goal > 0 ? round1((value / goal) * 100) : 0);

export const ADULT_AGE = 18;
export const MIN_AGE = 13;
export const MIN_GOAL = { adult: 1200, minor: 1800 };
export const MAX_GOAL = 6000;
const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725 };

/** Unknown age is treated like a minor: the cautious default. */
export const minimumGoal = (age) => (age != null && age >= ADULT_AGE ? MIN_GOAL.adult : MIN_GOAL.minor);

/** Mifflin-St Jeor maintenance estimate. Adults only; never applies a deficit. */
export function maintenanceCalories({ age, sex, weightKg, heightCm, activity }) {
  if (age == null || age < ADULT_AGE) return null;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
  return Math.round((bmr * (ACTIVITY[activity] ?? 1.2)) / 10) * 10;
}

/** User targets win; otherwise split the calorie goal 20/50/30, or use label daily values when there is no goal. */
export function macroTargets(prefs = {}) {
  const c = prefs.calorieGoal;
  const base = c
    ? { protein: (c * 0.2) / 4, carbohydrates: (c * 0.5) / 4, fat: (c * 0.3) / 9, fiber: (c / 1000) * 14 }
    : { protein: 50, carbohydrates: 275, fat: 78, fiber: 28 };
  const own = prefs.macroGoals ?? {};
  return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, own[k] || Math.round(v)]));
}

/** Consecutive completed days ending today, or yesterday when today is still open. */
export function streak(daysDone, today, addDays) {
  const set = new Set(daysDone);
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) { n++; day = addDays(day, -1); }
  return n;
}
