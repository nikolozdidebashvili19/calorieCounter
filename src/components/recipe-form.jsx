'use client';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { send, useApi } from '@/lib/client';
import { nf } from '@/lib/units';
import { Picture } from './pictures';
import { FoodSearch, MEAL_OPTIONS } from './meal-editor';
import { Button, Card, CardHead, Field, IconButton, More, Notice, useAction } from './ui';

let uid = 0;
const line = (i) => ({ key: ++uid, name: i.name, englishName: i.englishName, foodId: i.foodId ?? null, grams: i.grams ?? 100, quantity: i.quantity ?? '', per100g: i.per100g ?? null });
const clean = (ings) => ings.map((i) => ({ name: i.name, englishName: i.englishName, foodId: i.foodId, per100g: i.per100g, grams: Number(i.grams) || 0, quantity: i.quantity }));
const LABEL = [['calories', 'calories'], ['protein', 'g protein'], ['carbohydrates', 'g carbs'], ['fat', 'g fat'], ['fiber', 'g fiber']];

/** Recipe nutrition calculator. Every total comes from the server's food database, live as you type. */
export default function RecipeForm({ recipe }) {
  const router = useRouter();
  const ai = useApi('/api/me').data?.ai;
  const [f, setF] = useState({ name: recipe?.name ?? '', servings: recipe?.servings ?? 2, preparationMinutes: recipe?.preparationMinutes ?? '', difficulty: recipe?.difficulty ?? 'Easy', mealType: recipe?.mealType ?? '' });
  const [ings, setIngs] = useState(() => (recipe?.ingredients ?? []).map(line));
  const [steps, setSteps] = useState((recipe?.instructions ?? []).join('\n'));
  const [calc, setCalc] = useState(null);
  const [run, busy] = useAction();
  const payload = useDeferredValue(useMemo(() => JSON.stringify({ ingredients: clean(ings), servings: Math.max(1, Math.round(Number(f.servings)) || 1) }), [ings, f.servings]));
  useEffect(() => {
    const t = setTimeout(() => send('POST', '/api/recipes/calculate', JSON.parse(payload), { silent: true }).then(setCalc, () => {}), 250);
    return () => clearTimeout(t);
  }, [payload]);
  const upd = (key, v) => setIngs((x) => x.map((i) => (i.key === key ? { ...i, ...v } : i)));
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const help = () => run('ai', async () => {
    const r = await send('POST', '/api/ai/recipe-help', { name: f.name, servings: Number(f.servings) || 1, ingredients: ings.map((i) => `${i.name} ${i.grams} g`) }, { silent: true });
    const have = new Set(ings.map((i) => i.name.toLowerCase()));
    setIngs((x) => [...x, ...r.ingredients.filter((i) => !have.has(i.name.toLowerCase())).map(line)]);
    if (!steps.trim()) setSteps(r.instructions.join('\n'));
  }, 'Suggestions added. Check the amounts.');
  const save = (e) => {
    e.preventDefault();
    run('save', async () => {
      const data = { ...f, mealType: f.mealType || null, preparationMinutes: f.preparationMinutes || null, servings: Number(f.servings), ingredients: clean(ings), instructions: steps.split('\n').map((s) => s.trim()).filter(Boolean), isFavorite: recipe?.isFavorite ?? false, source: recipe?.source ?? 'user' };
      const r = await send(recipe ? 'PATCH' : 'POST', recipe ? `/api/recipes/${recipe._id}` : '/api/recipes', data);
      router.push(`/discover/recipes/${r._id}`);
    }, 'Recipe saved');
  };
  return (
    <form onSubmit={save} className="mx-auto grid max-w-2xl gap-4">
      <div className="grid gap-4">
        <Card className="grid gap-4"><Field label="Recipe name" required maxLength={120} {...bind('name')} />
          <div className="grid grid-cols-2 gap-3"><Field label="Feeds how many?" type="number" min={1} max={50} required {...bind('servings')} /><Field label="Time to make" type="number" min={0} max={1440} suffix="min" {...bind('preparationMinutes')} /></div><More label="Difficulty and meal"><div className="grid grid-cols-2 gap-3"><Field as="select" label="Difficulty" {...bind('difficulty')}>{['Easy', 'Medium', 'Hard'].map((d) => <option key={d}>{d}</option>)}</Field><Field as="select" label="Meal" {...bind('mealType')}><option value="">Any</option>{MEAL_OPTIONS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Field></div></More></Card>
        <Card><CardHead title="Ingredients" action={ai && <Button size="sm" variant="ghost" icon={Sparkles} busy={busy === 'ai'} disabled={!f.name.trim()} onClick={help}>Suggest amounts</Button>} />
          {ings.length > 0 && <ul className="mb-4">{ings.map((i, n) => { const l = calc?.lines[n]; const none = l && l.name === i.name && !l.nutrition; return <li key={i.key} className="border-b border-line py-2.5 last:border-0"><div className="flex items-center gap-2"><Picture name={i.englishName || i.name} className="size-10 shrink-0" /><div className="min-w-0 flex-1"><p className="font-semibold">{i.name}</p><p className="tnum text-sm text-muted">{none ? 'No nutrition data yet' : l?.nutrition && `${nf(l.nutrition.calories)} calories`}{l?.matchedName && l.matchedName !== i.name && `, as ${l.matchedName.toLowerCase()}`}</p></div><div className="relative w-26"><input aria-label={`Weight of ${i.name}`} type="number" min={0} max={10000} step="any" required className="field pr-7" value={i.grams} onChange={(e) => upd(i.key, { grams: e.target.value, quantity: '' })} /><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">g</span></div><IconButton label={`Remove ${i.name}`} icon={Trash2} onClick={() => setIngs((x) => x.filter((y) => y.key !== i.key))} /></div>
            {(none || i.own) && <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-sunk p-3 sm:grid-cols-5"><p className="col-span-full text-sm text-muted">Values per 100 g from the package:</p>{LABEL.map(([k, u]) => <Field key={k} label={u === 'calories' ? 'Calories' : u.slice(2).replace(/^./, (c) => c.toUpperCase())} type="number" min={0} step="any" value={i.per100g?.[k] ?? ''} onChange={(e) => upd(i.key, { own: true, per100g: { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0, ...i.per100g, [k]: Number(e.target.value) } })} />)}</div>}
          </li>; })}</ul>}
          <FoodSearch onPick={(x) => setIngs((a) => [...a, line({ name: x.name, foodId: x.id })])} onCustom={(n) => setIngs((a) => [...a, line({ name: n })])} /></Card>
        <Card><Field as="textarea" label="How to make it (one step per line)" rows={6} value={steps} onChange={(e) => setSteps(e.target.value)} /></Card>
      </div>
      <Card>
        {calc && ings.length > 0 ? <><p className="tnum text-3xl font-black">{nf(calc.perServing.calories)} <span className="text-base font-medium text-muted">calories for one person</span></p><More label="Protein, carbs, fat and fiber"><dl className="tnum">{LABEL.slice(1).map(([k, u]) => <div key={k} className="flex justify-between border-b border-line py-2 last:border-0"><dt>{u.slice(2).replace(/^./, (c) => c.toUpperCase())} for one person</dt><dd className="font-semibold">{nf(calc.perServing[k], 1)} g</dd></div>)}<div className="flex justify-between py-2"><dt>Whole recipe</dt><dd className="font-semibold">{nf(calc.total.calories)} calories</dd></div></dl></More>{calc.unmatched.length > 0 && <Notice tone="warn" className="mt-2">Not counted yet: {calc.unmatched.join(', ')}.</Notice>}</> : <p className="text-muted">Add an ingredient to see the calories.</p>}
        <Button type="submit" className="mt-5 w-full" icon={Plus} busy={busy === 'save'} disabled={!ings.length}>Save recipe</Button></Card>
    </form>
  );
}
