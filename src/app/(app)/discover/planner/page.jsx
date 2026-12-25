'use client';
import { ArrowLeftRight, ChefHat, ChevronLeft, ChevronRight, Heart, Plus, RefreshCw, ShoppingBasket, Sparkles, Trash2, Utensils } from 'lucide-react';
import { useState } from 'react';
import { MEAL_OPTIONS } from '@/components/meal-editor';
import { Choices, Group } from '@/components/preferences';
import { names, RecipeBody, RecipeRow } from '@/components/recipes';
import { Button, Card, cx, Empty, Field, IconButton, Load, More, Notice, PageHeader, Segmented, Sheet, Switch, useAction, useToast } from '@/components/ui';
import { Plate } from '@/components/visuals';
import { send, useApi, useToday } from '@/lib/client';
import { addDays, daysFrom, formatDay, weekStart } from '@/lib/dates';
import { missingIngredients } from '@/lib/grocery';
import { MEAL_LABEL, MEALS, sum } from '@/lib/nutrition';
import { nf } from '@/lib/units';

const DEFAULTS = { mealTypes: ['breakfast', 'lunch', 'dinner'], maxMinutes: null, budget: null, nutrition: [], useFridge: true, notes: '' };
function Options({ o, set }) {
  return (
    <div className="grid gap-5">
      <Group legend="Meals"><Choices multi options={MEAL_OPTIONS} value={o.mealTypes} onChange={(v) => set({ mealTypes: v })} /></Group>
      <Group legend="Time per meal"><Choices options={[[null, 'Any'], [15, '15 min'], [30, '30 min'], [60, '1 hour']]} value={o.maxMinutes} onChange={(v) => set({ maxMinutes: v })} /></Group>
      <Group legend="Budget"><Choices options={[[null, 'Any'], ['low', 'Low'], ['medium', 'Medium']]} value={o.budget} onChange={(v) => set({ budget: v })} /></Group>
      <Group legend="Leaning towards"><Choices multi options={[['high protein', 'More protein'], ['high fiber', 'More fiber'], ['more vegetables', 'More vegetables'], ['lower salt', 'Less salt']]} value={o.nutrition} onChange={(v) => set({ nutrition: v })} /></Group>
      <Switch label="Use my fridge" hint="Plan around ingredients you’ve confirmed" checked={o.useFridge} onChange={(v) => set({ useFridge: v })} />
      <Field label="Anything else? (optional)" maxLength={200} value={o.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="For example: soup on Friday" />
    </div>
  );
}
function MealSheet({ m, week, today, have, onClose, replace, busyAI }) {
  const [mode, setMode] = useState(null);
  const [day, setDay] = useState(m.day); const [type, setType] = useState(m.mealType); const [servings, setServings] = useState(1);
  const [run, busy] = useAction();
  const recipes = useApi(mode === 'replace' ? '/api/recipes' : null);
  const url = `/api/plan/meals/${m._id}`;
  const act = (k, fn, done, close = true) => run(k, async () => { await fn(); if (close) onClose(); }, done);
  const r = m.recipe; const eaten = m.status === 'eaten';
  return (
    <RecipeBody r={r} missing={eaten ? [] : missingIngredients(r.ingredients, have)} source={`plan:${m._id}`}>
      {eaten ? <Notice>You ate this, and it’s saved in your day.</Notice> : mode === 'move' ? <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); act('mv', () => send('PATCH', url, { day, mealType: type }), 'Meal moved'); }}><Field as="select" label="Day" value={day} onChange={(e) => setDay(e.target.value)}>{daysFrom(week, 7).map((d) => <option key={d} value={d}>{formatDay(d, { weekday: 'long', day: 'numeric' })}</option>)}</Field><Segmented label="Meal" value={type} onChange={setType} options={MEAL_OPTIONS} /><p className="text-sm text-muted">If something is planned there, the two swap places.</p><div className="flex gap-2"><Button type="submit" busy={busy === 'mv'}>Move</Button><Button variant="ghost" onClick={() => setMode(null)}>Cancel</Button></div></form>
        : mode === 'eat' ? <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); act('eat', () => send('POST', url, { day: m.day <= today ? m.day : today, servings }), 'Saved to your day'); }}><Field label="Servings you ate" type="number" min={0.25} max={10} step={0.25} required value={servings} onChange={(e) => setServings(e.target.value)} className="flex-1" /><Button type="submit" busy={busy === 'eat'}>Save</Button></form>
          : mode === 'replace' ? <div className="grid gap-3"><Button icon={Sparkles} busy={busyAI} onClick={async () => { if (await replace(m)) onClose(); }}>Suggest something else</Button>{recipes.data?.length > 0 && <><p className="font-semibold">Or pick one of yours</p><div className="max-h-72 overflow-y-auto">{recipes.data.map((x) => <RecipeRow key={x._id} r={x} onOpen={() => act('rp', () => send('POST', '/api/plan', { day: m.day, mealType: m.mealType, recipeId: x._id }), 'Meal replaced')} />)}</div></>}<Button variant="ghost" onClick={() => setMode(null)}>Cancel</Button></div>
            : <div className="flex flex-wrap gap-2"><Button icon={Utensils} onClick={() => setMode('eat')}>I ate this</Button>{m.status === 'planned' ? <Button variant="soft" icon={ChefHat} busy={busy === 'prep'} onClick={() => act('prep', () => send('PATCH', url, { status: 'prepared' }), 'Marked as prepared')}>Prepared</Button> : <Button variant="soft" busy={busy === 'prep'} onClick={() => act('prep', () => send('PATCH', url, { status: 'planned' }))}>Not prepared</Button>}<More label="More" className="w-full"><div className="flex flex-wrap gap-2"><Button variant="outline" icon={RefreshCw} onClick={() => setMode('replace')}>Replace</Button><Button variant="outline" icon={ArrowLeftRight} onClick={() => setMode('move')}>Move</Button><Button variant="outline" icon={Heart} aria-pressed={r.isFavorite} className={r.isFavorite ? '[&_svg]:fill-leaf [&_svg]:text-leaf' : ''} onClick={() => act('fav', () => send('PATCH', `/api/recipes/${r._id}`, { isFavorite: !r.isFavorite }), r.isFavorite ? 'Removed from favorites' : 'Saved to favorites', false)}>{r.isFavorite ? 'Favorite' : 'Save'}</Button><Button variant="danger-ghost" icon={Trash2} busy={busy === 'rm'} onClick={() => act('rm', () => send('DELETE', url), 'Removed from your plan')}>Remove</Button></div></More></div>}
    </RecipeBody>
  );
}
export default function Planner() {
  const today = useToday();
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState(null);
  const [o, setO] = useState(DEFAULTS);
  const [sheet, setSheet] = useState(null);
  const [run, busy] = useAction();
  const toast = useToast();
  const week = today && addDays(weekStart(today), offset * 7);
  const q = useApi(week && `/api/plan?week=${week}`);
  const fridge = useApi('/api/fridge');
  const have = (fridge.data?.ingredients ?? []).filter((i) => i.confirmed).flatMap((i) => [i.name, i.englishName]).filter(Boolean);
  const ai = useApi('/api/me').data?.ai;
  if (!today) return <Load q={{}} />;
  const days = daysFrom(week, 7);
  const day = picked && days.includes(picked) ? picked : days.includes(today) ? today : days[0];
  const generate = async (key, extra) => {
    const r = await run(key, () => send('POST', '/api/ai/plan', { ...o, week, ...extra }));
    if (r) toast(r.missed ? `Done. ${r.missed} ${r.missed === 1 ? 'meal' : 'meals'} couldn’t be matched to your diet, so ${r.missed === 1 ? 'that slot is' : 'those slots are'} unchanged.` : 'Your plan is ready');
    return r;
  };
  const making = busy === 'week';
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title="Meal plan" back="/discover" />
      <div className="mb-3 flex items-center justify-between"><IconButton label="Previous week" icon={ChevronLeft} onClick={() => setOffset(offset - 1)} /><h2 className="font-bold">{offset === 0 ? 'This week' : offset === 1 ? 'Next week' : `Week of ${formatDay(week, { day: 'numeric', month: 'long' })}`}</h2><IconButton label="Next week" icon={ChevronRight} onClick={() => setOffset(offset + 1)} /></div>
      <Load q={q}>{(plan) => {
        const of = (d) => MEALS.flatMap((m) => plan.meals.filter((x) => x.day === d && x.mealType === m));
        const own = of(day);
        const current = sheet?.meal && plan.meals.find((m) => m._id === sheet.meal);
        return (
          <>
            <div role="group" aria-label="Days" className="mb-4 grid grid-cols-7 gap-1.5">{days.map((d) => { const on = d === day; const ms = of(d); return (
              <button key={d} type="button" aria-pressed={on} aria-label={`${formatDay(d)}, ${ms.length} meals`} onClick={() => setPicked(d)} className={cx('flex press min-h-20 flex-col items-center rounded-2xl px-1 py-2.5', on ? 'bg-leaf text-white' : 'bg-surface hover:bg-leaf-soft')}>
                <span className={cx('text-sm font-bold', !on && 'text-muted')}>{formatDay(d, { weekday: 'short' })}</span><span className={cx('tnum text-lg font-extrabold', d === today && !on && 'text-leaf')}>{Number(d.slice(8))}</span>
                <span className="mt-1 flex gap-1">{ms.map((m) => <span key={m._id} className={cx('size-1.5 rounded-full', on ? 'bg-white' : 'bg-leaf', m.status === 'eaten' && 'opacity-40')} />)}</span>
              </button>); })}</div>
            {making && <Notice className="mb-4"><p role="status">Planning your week. This usually takes under a minute, and you can stay on this page.</p></Notice>}
            <div className="grid gap-4">
              <Card>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold">{formatDay(day)}</h2>{ai && own.length > 0 && <Button size="sm" variant="ghost" icon={RefreshCw} busy={busy === 'day'} disabled={Boolean(busy)} onClick={() => generate('day', { day, mealTypes: MEALS.filter((m) => own.some((x) => x.mealType === m && x.status !== 'eaten')).length ? MEALS.filter((m) => own.some((x) => x.mealType === m && x.status !== 'eaten')) : o.mealTypes })}>Other ideas</Button>}</div>
                {own.length > 0 && <p className="tnum text-sm text-muted">About {nf(sum(own.map((m) => m.recipe.nutritionPerServing)).calories)} calories. Counts only after you’ve eaten it.</p>}
                {own.length ? own.map((m) => (
                  <button key={m._id} type="button" onClick={() => setSheet({ meal: m._id })} className="flex w-full items-center gap-4 border-b border-line py-3 text-left last:border-0"><Plate names={names(m.recipe)} className="size-18 shrink-0" /><span className="min-w-0 flex-1"><span className="block text-sm text-muted">{MEAL_LABEL[m.mealType]}{m.status !== 'planned' && <span className="ml-2 font-semibold text-leaf-deep">{m.status === 'eaten' ? 'Eaten' : 'Prepared'}</span>}</span><span className="block font-bold leading-snug">{m.recipe.name}</span><span className="tnum text-sm text-muted">{m.recipe.preparationMinutes ? `${m.recipe.preparationMinutes} minutes` : `${nf(m.recipe.nutritionPerServing.calories)} calories`}</span></span><ChevronRight size={20} className="text-muted" aria-hidden /></button>
                )) : <Empty art={<Plate className="w-28" />} title="Nothing planned" action={ai && <Button variant="soft" icon={Sparkles} busy={busy === 'day'} disabled={Boolean(busy) || !o.mealTypes.length} onClick={() => generate('day', { day })}>Plan this day for me</Button>}>{ai ? 'We can suggest meals, or you can pick your own recipes.' : 'Pick one of your own recipes for this day.'}</Empty>}
                <Button variant="outline" icon={Plus} className="mt-3 w-full" onClick={() => setSheet({ add: true, type: MEALS.find((m) => !own.some((x) => x.mealType === m)) ?? 'dinner' })}>Add one of my recipes</Button>
              </Card>
              {plan.meals.length > 0 && <Button variant="soft" icon={ShoppingBasket} busy={busy === 'g'} onClick={async () => { const r = await run('g', () => send('POST', '/api/grocery/lists', { action: 'from-plan', week, ...(week <= today && { from: today }) })); if (r) toast(r.needed ? 'Missing ingredients added to your list' : 'You already have everything'); }}>Put what I need on my shopping list</Button>}
              {ai ? <Card><h2 className="mb-3 text-lg font-extrabold">Plan the whole week</h2><Button className="w-full" icon={Sparkles} busy={making} disabled={Boolean(busy) || !o.mealTypes.length || days[6] < today} onClick={() => generate('week', days[0] < today ? { from: today } : {})}>{plan.meals.length ? 'Make a new plan' : 'Plan my week for me'}</Button><More label="Choices" className="mt-2"><Options o={o} set={(v) => setO({ ...o, ...v })} /></More><p className="mt-1 text-sm text-muted">We leave out your allergies. Meals you’ve eaten stay as they are.</p></Card> : <p className="rounded-card bg-sunk p-5 text-muted">Plans made for you aren’t switched on yet. They need a Gemini key from the owner of this app.</p>}
            </div>
            <Sheet open={Boolean(current)} onClose={() => setSheet(null)} title={current?.recipe.name ?? ''}>{current && <MealSheet key={current._id} m={current} week={week} today={today} have={have} onClose={() => setSheet(null)} busyAI={busy === 'swap'} replace={(m) => generate('swap', { day: m.day, mealTypes: [m.mealType] })} />}</Sheet>
            <Sheet open={Boolean(sheet?.add)} onClose={() => setSheet(null)} title="Add a recipe">{sheet?.add && <PickRecipe type={sheet.type} day={day} onClose={() => setSheet(null)} />}</Sheet>
          </>
        );
      }}</Load></div>
  );
}
function PickRecipe({ type: initial, day, onClose }) {
  const [type, setType] = useState(initial);
  const q = useApi('/api/recipes');
  const [run] = useAction();
  return <div className="grid gap-4"><Segmented label="Meal" value={type} onChange={setType} options={MEAL_OPTIONS} /><Load q={q}>{(rs) => rs.length ? <div>{rs.map((r) => <RecipeRow key={r._id} r={r} onOpen={() => run(r._id, async () => { await send('POST', '/api/plan', { day, mealType: type, recipeId: r._id }); onClose(); }, 'Added to your plan')} />)}</div> : <Empty art={<Plate className="w-24" />} title="No recipes yet" action={<Button href="/discover/recipes/new">Create a recipe</Button>}>Recipes you save show up here.</Empty>}</Load></div>;
}
