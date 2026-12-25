import 'server-only';
import { MEALS } from '@/lib/nutrition';
import { buildRecipe } from '@/lib/recipes';
import { recipeConflicts } from '@/lib/restrictions';
import { generate, personContext } from './gemini';
import { recipeList, weekOutline } from './schemas';

const RULES = 'Balanced, realistic home-cooking recipes. Give ingredient weights in grams for the whole recipe. Steps are short and complete, with temperatures and times. Do not number the steps.';

/** Generates recipes, recomputes their nutrition from our database and drops any that break the person's restrictions. */
export async function generateRecipes({ user, request, count = 4 }) {
  const { recipes } = await generate({ userId: user._id, schema: recipeList, system: RULES, temperature: 0.8, prompt: `${personContext(user)}\n\nSuggest ${count} recipe${count > 1 ? 's' : ''}.\n${request}` });
  const safe = recipes.filter((r) => !recipeConflicts(r, user.preferences).length);
  return { recipes: safe.map((r) => ({ ...buildRecipe(r), source: 'ai' })), removed: recipes.length - safe.length };
}

const constraints = (o) => [
  o.maxMinutes && `Each recipe takes at most ${o.maxMinutes} minutes.`,
  o.budget && `Budget: ${o.budget}.`,
  o.nutrition?.length && `Nutrition focus: ${o.nutrition.join(', ')}.`,
  o.available?.length && `Use what is already at home where it fits (data): ${o.available.join(', ')}.`,
  o.notes && `The person's note (data): ${JSON.stringify(o.notes)}`,
].filter(Boolean).join('\n');

export async function generateDay({ user, day, slots, options, dishes, avoid }) {
  const wanted = slots.map((s) => `${s}${dishes?.[s] ? `: ${dishes[s]}` : ''}`).join('; ');
  const run = (types) => generateRecipes({
    user, count: types.length,
    request: `One recipe for each of these meals on ${day}: ${wanted}. ${types.length < slots.length ? `Only return: ${types.join(', ')}, and pick a different dish that respects every restriction.` : ''} Set mealType accordingly. 2 servings unless the dish suggests otherwise.\n${constraints(options)}${avoid?.length ? `\nChoose dishes different from: ${avoid.join(', ')}.` : ''}`,
  });
  const got = {};
  const take = ({ recipes }) => { for (const r of recipes) if (slots.includes(r.mealType)) got[r.mealType] ??= r; };
  take(await run(slots));
  const left = slots.filter((s) => !got[s]);
  if (left.length) take(await run(left).catch(() => ({ recipes: [] })));
  return got;
}

export async function outlineWeek({ user, days, slots, options }) {
  const res = await generate({ userId: user._id, schema: weekOutline, temperature: 0.9, prompt: `${personContext(user)}\n\nPlan varied dish names for these days: ${days.join(', ')}. For each day give exactly: ${slots.join(', ')}. Avoid repeating a dish; reuse ingredients across days to limit waste.\n${constraints(options)}` });
  return Object.fromEntries(res.days.map((d) => [d.day, Object.fromEntries(d.meals.filter((m) => MEALS.includes(m.mealType)).map((m) => [m.mealType, m.dish]))]));
}
