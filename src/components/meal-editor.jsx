'use client';
import { Minus, Plus, Search, Trash2 } from 'lucide-react';
import { useDeferredValue, useId, useState } from 'react';
import { photoForm, mealNow, send, useApi } from '@/lib/client';
import { NUTRIENTS, round1, scale, sum } from '@/lib/nutrition';
import { portionOf, sayPortion } from '@/lib/portions';
import { nf } from '@/lib/units';
import { Picture } from './pictures';
import { Button, cx, EstimateTag, Field, IconButton, More, Notice, Segmented, useAction } from './ui';

const LABEL = { calories: 'Calories', protein: 'Protein', carbohydrates: 'Carbs', fat: 'Fat', fiber: 'Fiber' };
export const MEAL_OPTIONS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snack']];
let uid = 0;
/** Editable rows keep nutrition per gram, so changing the portion never accumulates rounding errors. */
const toRow = (i) => { const g = Number(i.quantityGrams) || 0; return { key: ++uid, name: i.name, portion: portionOf(i.name), grams: g, confidence: i.confidence, base: Object.fromEntries(NUTRIENTS.map((k) => [k, i[k] ?? 0])), baseGrams: g || 1 }; };
const values = (r) => scale(r.base, (Number(r.grams) || 0) / r.baseGrams);
/** Foods sold raw or dry come after the ready-to-eat version, which is what people usually log. */
const RAW = /\b(raw|uncooked|dry)\b/i;

export function FoodSearch({ onPick, onCustom, autoFocus, cookedFirst }) {
  const [q, setQ] = useState('');
  const term = useDeferredValue(q.trim());
  const id = useId();
  const { data, isLoading } = useApi(term.length > 1 ? `/api/foods?q=${encodeURIComponent(term)}` : null);
  const list = cookedFirst ? [...(data ?? [])].sort((a, b) => RAW.test(a.name) - RAW.test(b.name)) : data ?? [];
  const pick = (f) => { onPick(f); setQ(''); };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-extrabold">Type a food</label>
      <div className="relative"><Search size={20} aria-hidden className="absolute left-4 top-4 text-muted" /><input id={id} autoFocus={autoFocus} autoComplete="off" className="field pl-12" placeholder="Eggs, soup, apple…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (list[0] && term.length > 1) pick(list[0]); } }} /></div>
      {term.length > 1 && (
        <ul className="mt-2 max-h-80 overflow-y-auto rounded-2xl bg-surface">
          {list.map((f) => <li key={f.id} className="border-b border-line last:border-0"><button type="button" onClick={() => pick(f)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-sunk"><Picture name={f.name} className="size-9 shrink-0" /><span className="font-bold">{f.name}</span></button></li>)}
          {onCustom && !isLoading && <li><button type="button" onClick={() => { onCustom(q.trim()); setQ(''); }} className="flex min-h-14 w-full items-center gap-3 px-4 text-left font-bold text-leaf-deep hover:bg-sunk"><Plus size={22} className="shrink-0" aria-hidden />Not listed? Add “{q.trim()}” yourself</button></li>}
        </ul>
      )}
    </div>
  );
}

const QUICK = [['Egg', 'Egg', 'egg'], ['Bread', 'White bread', 'bread'], ['Rice', 'White rice, cooked', 'rice'], ['Pasta', 'Pasta, cooked', 'pasta'], ['Chicken', 'Chicken breast, cooked', 'chicken'], ['Potato', 'Potato', 'potato'], ['Cheese', 'Cheddar cheese', 'cheese'], ['Yogurt', 'Plain yogurt', 'yogurt'], ['Tomato', 'Tomato', 'tomato'], ['Banana', 'Banana', 'banana'], ['Apple', 'Apple', 'apple'], ['Coffee', 'Coffee, black', 'coffee']];
function QuickPicks({ onPick }) {
  const [run, busy] = useAction();
  const pick = (name) => run(name, async () => { const f = (await (await fetch(`/api/foods?q=${encodeURIComponent(name)}`)).json()).find((x) => x.name === name); if (!f) throw new Error('That food isn’t available. Try typing it.'); onPick(f); });
  return <div><p className="mb-2 font-extrabold">Or tap a picture</p><ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">{QUICK.map(([label, name, art]) => <li key={name}><button type="button" disabled={busy != null} onClick={() => pick(name)} className="press flex w-full flex-col items-center gap-1 rounded-2xl bg-surface pb-2.5 pt-3 font-extrabold hover:bg-sunk disabled:opacity-60"><Picture name={art} className="size-14" />{label}</button></li>)}</ul></div>;
}

function Row({ row, onChange, onRemove, startOpen }) {
  const v = values(row);
  const p = row.portion;
  const count = Math.round((Number(row.grams) || 0) / p.grams * 2) / 2;
  const step = (d) => onChange({ ...row, grams: Math.min(5000, Math.max(0.5, count + d) * p.grams) });
  const setNutrient = (k, val) => { const all = { ...values(row), [k]: Math.max(0, Number(val) || 0) }; onChange({ ...row, base: all, baseGrams: Number(row.grams) || 1 }); };
  const round = 'press grid size-12 shrink-0 place-items-center rounded-full bg-leaf text-white hover:bg-leaf-deep disabled:bg-sunk disabled:text-muted';
  return (
    <li className="rounded-card bg-surface p-4">
      <div className="flex items-center gap-3"><Picture name={row.name} className="size-14 shrink-0" /><div className="min-w-0 flex-1"><p className="text-lg font-extrabold leading-tight">{row.name}</p><p className="tnum text-sm text-muted">{nf(v.calories)} calories</p></div><IconButton label={`Remove ${row.name || 'food'}`} icon={Trash2} onClick={onRemove} className="-mr-2 self-start" /></div>
      {row.confidence != null && row.confidence < 0.7 && <p className="mt-2 rounded-xl bg-notice px-3 py-2 text-sm font-bold text-notice-ink">We’re not sure about this one. Is it right?</p>}
      <div role="group" aria-label={`How much ${row.name}`} className="mt-3 flex items-center justify-between gap-2">
        <button type="button" aria-label="Less" disabled={count <= 0.5} onClick={() => step(-0.5)} className={round}><Minus size={24} strokeWidth={3} aria-hidden /></button>
        <p aria-live="polite" className="text-center"><span className="block text-lg font-extrabold leading-tight">{sayPortion(Math.max(0.5, count), p)}</span><span className="tnum text-sm text-muted">about {nf(row.grams)} g</span></p>
        <button type="button" aria-label="More" onClick={() => step(count < 0.5 ? 0 : 0.5)} className={round}><Plus size={24} strokeWidth={3} aria-hidden /></button>
      </div>
      <More label={startOpen ? 'Fill in the label values' : 'Change details'} open={startOpen} className="mt-1">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Name" value={row.name} maxLength={120} required onChange={(e) => onChange({ ...row, name: e.target.value })} className="col-span-full" />
          <Field label="Exact weight" type="number" inputMode="decimal" min={0} max={5000} step="any" required suffix="g" value={row.grams} onChange={(e) => onChange({ ...row, grams: e.target.value })} />
          {NUTRIENTS.map((k) => <Nutrient key={`${k}${row.grams}`} label={LABEL[k]} unit={k === 'calories' ? 'kcal' : 'g'} value={v[k]} onCommit={(x) => setNutrient(k, x)} />)}
        </div>
      </More>
    </li>
  );
}
function Nutrient({ label, unit, value, onCommit }) {
  const [t, setT] = useState(String(value));
  return <Field label={label} type="number" inputMode="decimal" min={0} step="any" suffix={unit} value={t} onChange={(e) => { setT(e.target.value); onCommit(e.target.value); }} />;
}

/**
 * Review and save a meal. Used for picked foods, editing and photo scans,
 * so an estimate always passes through the same confirmation before it is stored.
 */
export default function MealEditor({ day, initial = {}, photo, entryId, onSaved, submitLabel }) {
  const [name, setName] = useState(initial.mealName ?? '');
  const [meal, setMeal] = useState(() => initial.mealType ?? mealNow());
  const [when, setWhen] = useState(initial.day ?? day);
  const [rows, setRows] = useState(() => (initial.items ?? []).map(toRow));
  const [fresh, setFresh] = useState(null);
  const [run, busy] = useAction();
  const items = rows.map((r) => ({ name: r.name.trim(), quantityGrams: round1(Number(r.grams) || 0), ...values(r) }));
  const total = sum(items);
  const add = (item) => { const r = toRow(item); setRows((x) => [...x, r]); return r.key; };
  const pick = (f) => { const g = portionOf(f.name).grams; add({ ...f, ...scale(f, g / 100), quantityGrams: g }); };

  const save = (e) => {
    e.preventDefault(); e.stopPropagation();
    run('save', async () => {
      const data = { day: when, mealType: meal, mealName: name.trim() || items.slice(0, 3).map((i) => i.name.split(',')[0]).join(', ').slice(0, 120), items };
      if (entryId) await send('PATCH', `/api/diary/${entryId}`, data);
      else {
        // A failed photo upload should not cost anyone their meal.
        const imageUrl = photo ? await send('POST', '/api/images', photoForm(photo), { silent: true }).then((r) => r.url, () => null) : initial.imageUrl;
        await send('POST', '/api/diary', { ...data, imageUrl, source: initial.source ?? 'manual', estimated: Boolean(initial.estimated), date: new Date().toISOString() });
      }
      onSaved?.();
    }, entryId ? 'Changes saved' : 'Saved');
  };
  const finder = <div className="grid gap-5"><FoodSearch cookedFirst autoFocus={false} onPick={pick} onCustom={(n) => setFresh(add({ name: n, quantityGrams: portionOf(n).grams }))} /><QuickPicks onPick={pick} /></div>;
  return (
    <form onSubmit={save} className="grid gap-5">
      {rows.length > 0 && <ul className="grid gap-3">{rows.map((r) => <Row key={r.key} row={r} startOpen={r.key === fresh} onChange={(n) => setRows((x) => x.map((y) => (y.key === r.key ? n : y)))} onRemove={() => setRows((x) => x.filter((y) => y.key !== r.key))} />)}</ul>}
      {rows.length > 0 ? <More key={rows.length} label="Add another food" className="rounded-card bg-leaf-soft px-4 py-1.5">{finder}</More> : finder}
      {rows.length > 0 && <>
        <div><p className="mb-2 font-extrabold">Which meal?</p><Segmented label="Meal" value={meal} onChange={setMeal} options={MEAL_OPTIONS} /></div>
        <More label="Change name or day"><div className="grid grid-cols-2 gap-3"><Field label="Meal name" value={name} maxLength={120} placeholder={items[0]?.name} onChange={(e) => setName(e.target.value)} /><Field label="Day" type="date" required value={when} onChange={(e) => setWhen(e.target.value)} /></div></More>
        {initial.estimated && !entryId && <p className="text-sm text-muted">These numbers are guesses from a photo, not exact measurements.</p>}
        <div className={cx('sticky z-20 flex items-center justify-between gap-4 rounded-card bg-ink p-3 pl-5 text-white', entryId ? 'bottom-2' : 'bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-4')}><p className="leading-tight"><span className="tnum block text-lg font-extrabold">{nf(total.calories)}</span><span className="flex items-center gap-1.5 text-sm">calories{initial.estimated && <EstimateTag />}</span></p><Button type="submit" busy={busy === 'save'}>{submitLabel ?? (entryId ? 'Save changes' : 'Save')}</Button></div>
      </>}
      {!rows.length && entryId && <Notice tone="warn">Add at least one food, or delete the meal instead.</Notice>}
    </form>
  );
}
