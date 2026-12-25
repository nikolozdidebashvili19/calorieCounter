'use client';
import { Clock, Heart, ListPlus, NotebookPen } from 'lucide-react';
import { useState } from 'react';
import { send } from '@/lib/client';
import { nf } from '@/lib/units';
import { Button, cx, EstimateTag, More, Notice, useAction } from './ui';
import { Picture, Plate } from './pictures';
import { MacroLine } from './visuals';

export const names = (r) => r.ingredients.map((i) => i.englishName || i.name);
export function RecipeRow({ r, onOpen, children }) {
  return (
    <div className="flex items-center gap-3 border-b border-line py-3 last:border-0">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-4 rounded-2xl text-left"><Plate names={names(r)} className="size-18 shrink-0" />
        <span className="min-w-0"><span className="block font-bold leading-snug">{r.name}{r.isFavorite && <Heart size={15} className="ml-1.5 inline fill-leaf text-leaf" aria-label="Favorite" />}</span><span className="tnum mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">{r.preparationMinutes ? <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden />{r.preparationMinutes} min</span> : null}<span>{r.difficulty}</span></span></span></button>
      {children}
    </div>
  );
}
/** Full recipe: nutrition, ingredients with what's missing, and steps. */
export function RecipeBody({ r, missing = [], source, children }) {
  const [run, busy] = useAction();
  const [added, setAdded] = useState(false);
  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-4"><Plate names={names(r)} className="size-24 shrink-0" /><div><p className="flex flex-wrap items-center gap-2"><span className="tnum text-lg font-black">{nf(r.nutritionPerServing.calories)} calories</span><EstimateTag /></p><p className="text-sm text-muted">for one person, makes {r.servings}</p><p className="mt-1 text-sm text-muted">{r.preparationMinutes ? `${r.preparationMinutes} minutes, ${r.difficulty.toLowerCase()}` : r.difficulty}</p></div></div>
      {children}
      <section><h3 className="mb-1 text-lg font-extrabold">Ingredients</h3><ul>{r.ingredients.map((i, n) => <li key={n} className="flex items-center gap-3 border-b border-line py-2 last:border-0"><Picture name={i.englishName || i.name} className="size-9 shrink-0" /><span className="inline-block flex-1 first-letter:uppercase">{i.name}</span><span className="tnum shrink-0 text-muted">{i.quantity || `${nf(i.grams)} g`}</span></li>)}</ul></section>
      {missing.length > 0 && <section className="rounded-2xl bg-notice p-4 text-notice-ink"><h3 className="font-bold">Not on your fridge list</h3><p className="mt-0.5">{missing.map((i) => i.name).join(', ')}</p><Button size="sm" variant="outline" className="mt-3" icon={ListPlus} disabled={added} busy={busy === 'add'} onClick={() => run('add', async () => { await send('POST', '/api/grocery', { items: missing.map(({ name, englishName, quantity }) => ({ name, englishName, quantity: quantity ?? '', source })) }); setAdded(true); }, 'Added to your shopping list')}>{added ? 'On your list' : 'Add to shopping list'}</Button></section>}
      {r.instructions.length > 0 && <section><h3 className="mb-2 text-lg font-extrabold">Steps</h3><ol className="grid gap-3">{r.instructions.map((s, n) => <li key={n} className="flex gap-3"><span className="tnum grid size-7 shrink-0 place-items-center rounded-full bg-leaf-soft text-sm font-bold text-leaf-deep">{n + 1}</span><p className="max-w-[60ch]">{s}</p></li>)}</ol></section>}
      <More label="More about the numbers"><MacroLine n={r.nutritionPerServing} className="mb-2" />{!r.unmatchedIngredients?.length && <NutritionSource r={r} />}</More>
      {r.unmatchedIngredients?.length > 0 && <NutritionSource r={r} />}
    </div>
  );
}
export function NutritionSource({ r }) {
  if (r.unmatchedIngredients?.length) return <Notice tone="warn">No nutrition data for {r.unmatchedIngredients.join(', ')}, so the real values are higher than shown.</Notice>;
  return <p className="text-sm text-muted">Calculated from ingredient weights and reference food values.{r.estimatedIngredients?.length > 0 && ` Not in our food table, so estimated: ${r.estimatedIngredients.join(', ')}.`}</p>;
}
export const toRecipePayload = (r) => ({ name: r.name, englishName: r.englishName, mealType: r.mealType, difficulty: r.difficulty, preparationMinutes: r.preparationMinutes, servings: r.servings, instructions: r.instructions, source: r.source ?? 'ai', ingredients: r.ingredients.map(({ name, englishName, grams, quantity, foodId, per100g }) => ({ name, englishName, grams, quantity, foodId, per100g })) });
export function SaveRecipe({ r, className }) {
  const [saved, setSaved] = useState(false);
  const [run, busy] = useAction();
  return <Button variant={saved ? 'soft' : 'primary'} icon={saved ? Heart : NotebookPen} disabled={saved} busy={busy === 's'} className={cx(className)} onClick={() => run('s', async () => { await send('POST', '/api/recipes', toRecipePayload(r)); setSaved(true); }, 'Saved to your recipes')}>{saved ? 'Saved' : 'Save recipe'}</Button>;
}
