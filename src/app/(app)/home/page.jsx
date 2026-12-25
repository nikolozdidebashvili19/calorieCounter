'use client';
import { ChevronRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { MealSheet } from '@/components/meals';
import { Card, cx, Load } from '@/components/ui';
import { MealImage } from '@/components/visuals';
import { glasses, WaterGlasses } from '@/components/water';
import { addHref } from '@/lib/add-target';
import { useApi, useToday } from '@/lib/client';
import { MEALS } from '@/lib/nutrition';
import { nf } from '@/lib/units';

const TILE = { breakfast: ['Breakfast', 'bg-breakfast'], lunch: ['Lunch', 'bg-lunch text-white'], dinner: ['Dinner', 'bg-dinner text-white'], snack: ['Snack', 'bg-snack'] };
const COUNT = ['Nothing added yet', 'One meal today', 'Two meals today', 'Three meals today', 'Four meals today'];
const inWords = (eaten, goal) => (goal ? `${nf(eaten)} of ${nf(goal)} calories` : `${nf(eaten)} calories so far`);
function Plateful({ meal, own, day, onOpen }) {
  const [label, color] = TILE[meal];
  const box = 'press flex w-full flex-col items-center rounded-card px-3 pb-4 pt-3.5 text-center';
  if (!own.length) return (
    <Link href={addHref(meal, day, day)} aria-label={`Add ${label.toLowerCase()}`} className={cx(box, 'bg-leaf-soft text-leaf-deep hover:bg-[#d5e8cf]')}>
      <span className="grid aspect-square w-[78%] max-w-32 place-items-center rounded-full border-3 border-dashed border-leaf"><Plus size={48} strokeWidth={3} aria-hidden /></span>
      <span className="mt-2 text-lg font-black leading-tight">{label}</span><span className="text-sm">Tap to add</span>
    </Link>);
  return (
    <button type="button" onClick={onOpen} className={cx(box, color)}>
      <MealImage key={own.length} url={own.find((e) => e.imageUrl)?.imageUrl} names={own.flatMap((e) => e.items.map((i) => i.name))} className="plate-in aspect-square w-[78%] max-w-32" />
      <span className="mt-2 text-lg font-black leading-tight">{label}</span><span className="line-clamp-1 text-sm">{own[0].mealName}{own.length > 1 && ` +${own.length - 1}`}</span>
    </button>);
}
export default function Today() {
  const day = useToday();
  const q = useApi(day && `/api/dashboard?day=${day}`);
  const [open, setOpen] = useState(null);
  return (
    <Load q={q}>{(d) => {
      const { preferences: p } = d.user;
      return (
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-black tracking-tight">{COUNT[d.entries.length] ?? `${d.entries.length} meals today`}</h1>
          {d.entries.length > 0 ? <Link href="/diary" className="mb-4 mt-0.5 inline-flex min-h-11 items-center gap-0.5 font-bold text-leaf-deep hover:underline">{inWords(d.totals.calories, p.calorieGoal)}<ChevronRight size={18} className="shrink-0" aria-hidden /></Link> : <p className="mb-4 mt-1.5 text-muted">Tap a plate to add what you ate.</p>}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">{MEALS.map((m) => <Plateful key={m} meal={m} day={d.day} own={d.entries.filter((e) => e.mealType === m)} onOpen={() => setOpen(m)} />)}</div>
          <Card className="mt-3 lg:mt-4">
            <div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-lg font-black">Water</h2><Link href="/water" className="tnum inline-flex min-h-11 items-center gap-0.5 font-bold text-leaf-deep hover:underline">{glasses(d.water, p)}<ChevronRight size={18} aria-hidden /></Link></div>
            <WaterGlasses water={d.water} prefs={p} day={d.day} />
          </Card>
          <MealSheet meal={open} entries={d.entries.filter((e) => e.mealType === open)} day={d.day} today={d.day} onClose={() => setOpen(null)} />
        </div>
      );
    }}</Load>
  );
}
