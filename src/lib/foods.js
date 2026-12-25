import 'server-only';
import usda from './data/foods.json';
import { STARTER_FOODS } from './data/starter-foods';
import { forGrams, round1, scale, sum } from './nutrition';
import { ingredientKey, norm, singular } from './text';

const GROCERY = [[/vegetable/i, 'Vegetables'], [/fruit/i, 'Fruits'], [/poultry|beef|pork|lamb|fish|sausage/i, 'Meat and fish'], [/dairy/i, 'Dairy'], [/cereal|baked/i, 'Grains']];
const words = (s) => norm(s).split(' ').map(singular);

const FOODS = [
  ...STARTER_FOODS,
  ...usda.map(([id, name, cat, calories, protein, carbohydrates, fat, fiber]) => ({
    id: `u:${id}`, name, aliases: [], source: 'usda', category: GROCERY.find(([re]) => re.test(cat))?.[1] ?? 'Other', calories, protein, carbohydrates, fat, fiber,
  })),
].map((f) => ({ ...f, tokens: new Set(words([f.name, ...f.aliases].join(' '))), keys: new Set([f.name, f.name.split(',')[0], ...f.aliases].map(ingredientKey)) }));
const byId = new Map(FOODS.map((f) => [f.id, f]));
const exact = new Map();
// Aliases win over the part before a comma, so "rice" is not resolved by accident of table order.
for (const f of STARTER_FOODS) for (const a of [f.name, ...f.aliases]) if (!exact.has(ingredientKey(a))) exact.set(ingredientKey(a), byId.get(f.id));
for (const f of FOODS) for (const k of f.keys) if (!exact.has(k)) exact.set(k, f);

const present = ({ tokens: _t, keys: _k, aliases: _a, ...f }) => f;
export const getFood = (id) => (byId.has(id) ? present(byId.get(id)) : null);

export function searchFoods(q, limit = 20) {
  const query = words(q).filter(Boolean);
  if (!query.length) return [];
  const key = ingredientKey(q);
  return FOODS.map((f) => {
    const toks = [...f.tokens];
    let score = 0;
    for (const w of query) {
      if (f.tokens.has(w)) score += 3;
      else if (toks.some((t) => t.startsWith(w))) score += 1.5;
      else return null;
    }
    if (f.keys.has(key)) score += 6;
    if (words(f.name)[0].startsWith(query[0])) score += 2;
    if (f.source === 'reference') score += 1;
    return { f, score: score - toks.length * 0.05 };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, limit).map(({ f }) => present(f));
}

/** Conservative match: only an exact ingredient name (after normalising) counts. */
export function matchFood(name) {
  const f = exact.get(ingredientKey(name));
  return f ? present(f) : null;
}

const KEYWORDS = [
  ['Meat and fish', /\b(chicken|beef|pork|lamb|turkey|fish|salmon|tuna|shrimp|prawn|bacon|ham|sausage|steak|mince|cod|duck|veal)s?\b/],
  ['Dairy', /\b(milk|cheese|yogh?urt|butter|cream|egg|kefir|mozzarella|feta)s?\b/],
  ['Grains', /\b(rice|pasta|bread|flour|oat|noodle|tortilla|cereal|quinoa|bun|bagel|spaghetti|barley)s?\b/],
  ['Fruits', /\b(apple|banana|berry|berries|orange|lemon|lime|grape|melon|mango|fruit|peach|pear)s?\b/],
  ['Vegetables', /\b(tomato|onion|pepper|lettuce|cabbage|carrot|potato|bean sprout|squash|herb|salad|mushroom|spinach|vegetable)(es|s)?\b/],
];
export const groceryCategory = (name) => {
  if (/\b(peanut|almond|nut|coconut|oat|soy) (butter|milk|cream)|broth|stock|sauce|powder|spice|oil\b/.test(norm(name))) return 'Other';
  return matchFood(name)?.category ?? KEYWORDS.find(([, re]) => re.test(norm(name)))?.[0] ?? 'Other';
};

/**
 * Recipe nutrition from the food database. Ingredients without a match use `per100g`
 * when one was supplied (a user label or an AI estimate) and are reported in `estimated`;
 * otherwise they count as zero and are reported in `unmatched`, so gaps are always visible.
 */
export function calculateRecipe(ingredients, servings = 1) {
  const estimated = [];
  const unmatched = [];
  const lines = ingredients.map((ing) => {
    const food = (ing.foodId && getFood(ing.foodId)) || matchFood(ing.englishName || ing.name);
    const base = food ?? ing.per100g;
    if (!food) (ing.per100g ? estimated : unmatched).push(ing.name);
    return { ...ing, foodId: food?.id ?? null, matchedName: food?.name ?? null, nutrition: base ? forGrams(base, ing.grams) : null };
  });
  const total = sum(lines.map((l) => l.nutrition));
  const perServing = scale(total, 1 / servings);
  perServing.calories = Math.round(perServing.calories);
  total.calories = round1(total.calories);
  return { lines, total, perServing, estimated, unmatched };
}
