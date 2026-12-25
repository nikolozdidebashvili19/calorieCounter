import { z } from 'zod';

const n = (max) => z.number().min(0).max(max);
const short = z.string().min(1).max(120);
const macros = { calories: n(9000), protein: n(500), carbohydrates: n(1000), fat: n(900), fiber: n(200) };
const confidence = z.number().min(0).max(1).describe('0 = guess, 1 = certain');

export const foodAnalysis = z.object({
  isFood: z.boolean().describe('false when no food or drink is visible'),
  mealName: z.string().max(120),
  items: z.array(z.object({ name: short, englishName: short, quantityGrams: n(5000), ...macros, confidence })).max(25),
});
export const fridgeAnalysis = z.object({
  ingredients: z.array(z.object({ name: short, englishName: short, quantity: z.string().max(60).describe('visible amount such as "2" or "1 carton", empty when unclear'), confidence })).max(80),
});
export const menuAnalysis = z.object({
  kind: z.enum(['menu', 'meal', 'none']),
  restaurantItems: z.array(z.object({ name: short, description: z.string().max(300), portionGrams: n(3000), ...macros, confidence, ingredients: z.array(short).max(30) })).max(40),
});
const per100 = z.object({ calories: n(900), protein: n(100), carbohydrates: n(100), fat: n(100), fiber: n(100) });
export const aiRecipe = z.object({
  name: short, englishName: short,
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  preparationMinutes: z.number().int().min(1).max(600).describe('total time including cooking'),
  servings: z.number().int().min(1).max(12),
  ingredients: z.array(z.object({
    name: short, englishName: short.describe('plain English ingredient, e.g. "chicken breast", "olive oil", "white rice"'),
    grams: n(5000).describe('total weight for all servings, as added to the recipe'), quantity: z.string().max(60).describe('household amount, e.g. "2 eggs", "1 tbsp"'),
    per100g: per100.describe('typical values per 100 g, used only when our food database has no match'),
  })).min(1).max(25),
  instructions: z.array(z.string().min(1).max(600)).min(1).max(15),
});
export const recipeList = z.object({ recipes: z.array(aiRecipe).max(6) });
export const weekOutline = z.object({ days: z.array(z.object({ day: z.string(), meals: z.array(z.object({ mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']), dish: short })).max(4) })).max(7) });
export const chatReply = z.object({
  reply: z.string().min(1).max(3000),
  containsEstimates: z.boolean(),
  mentionedDishes: z.array(z.object({ englishName: short, ingredients: z.array(short).max(30).describe('main ingredients in English') })).max(8).describe('every dish or food you suggest eating; empty when you suggest none'),
  followUps: z.array(z.string().max(80)).max(3),
});
export const summary = z.object({ summary: z.string().min(1).max(700) });
export const recipeHelp = z.object({ ingredients: z.array(z.object({ name: short, englishName: short, grams: n(5000) })).max(25), instructions: z.array(z.string().max(600)).max(15) });

/**
 * Gemini refuses schemas whose length and number limits add up to "too many states".
 * Say the limits in words instead; the answer is still checked against the full schema below.
 */
export function forGemini(node) {
  if (Array.isArray(node)) return node.map(forGemini);
  if (!node || typeof node !== 'object') return node;
  const { $schema, additionalProperties, minimum, maximum, exclusiveMinimum, exclusiveMaximum, minLength, maxLength, minItems, maxItems, pattern, properties, ...rest } = node;
  const said = [
    node.type === 'array' && maxItems != null && `${minItems ? `${minItems} to` : 'at most'} ${maxItems} items`,
    node.type === 'string' && maxLength != null && `at most ${maxLength} characters`,
    ['number', 'integer'].includes(node.type) && maximum != null && Math.abs(maximum) < 1e9 && `from ${minimum ?? 0} to ${maximum}`,
  ].filter(Boolean).join(', ');
  const out = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, k === 'required' || k === 'enum' ? v : forGemini(v)]));
  if (properties) out.properties = Object.fromEntries(Object.entries(properties).map(([k, v]) => [k, forGemini(v)]));
  if (said) out.description = [rest.description, said].filter(Boolean).join('; ');
  return out;
}
