import 'server-only';
import { calculateRecipe } from './foods';

/** Recomputes nutrition on the server so stored values never depend on what the client or the model sent. */
export function buildRecipe(data) {
  const calc = calculateRecipe(data.ingredients, data.servings);
  return {
    ...data,
    ingredients: calc.lines.map(({ matchedName: _m, nutrition: _n, ...i }) => ({ ...i, quantity: i.quantity || `${i.grams} g` })),
    nutritionPerServing: calc.perServing, estimatedIngredients: calc.estimated, unmatchedIngredients: calc.unmatched,
  };
}
export const recipeEntryItem = (r, servings = 1) => {
  const grams = r.ingredients.reduce((s, i) => s + i.grams, 0) / r.servings;
  const n = r.nutritionPerServing.toObject?.() ?? r.nutritionPerServing;
  return { name: r.name, quantityGrams: Math.round(grams * servings), ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.round(v * servings * 10) / 10])) };
};
