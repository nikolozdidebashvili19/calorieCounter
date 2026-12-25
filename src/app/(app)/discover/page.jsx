'use client';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Picture, Plate } from '@/components/pictures';
import { names } from '@/components/recipes';
import { cx, Load, PageHeader } from '@/components/ui';
import { useApi, useToday } from '@/lib/client';
import { MEAL_LABEL, MEALS } from '@/lib/nutrition';

export default function Cook() {
  const today = useToday();
  const me = useApi('/api/me').data;
  const plan = useApi(today && `/api/plan?week=${today}`);
  const recipes = useApi('/api/recipes');
  const grocery = useApi('/api/grocery');
  if (!me) return <Load q={{}} />;
  const left = grocery.data?.list.items.filter((i) => !i.purchased).length;
  const planned = MEALS.flatMap((m) => (plan.data?.meals ?? []).filter((x) => x.day === today && x.mealType === m && x.status !== 'eaten'));
  const TILES = [
    ['/scan/fridge', 'fridge', 'My fridge', me.ai ? 'Get ideas from what I have' : 'Keep a list of what I have', 'bg-water text-white'],
    ['/discover/planner', 'calendar', 'Meal plan', 'What to eat this week', 'bg-breakfast'],
    ['/discover/recipes', 'book', 'My recipes', recipes.data?.length ? `${recipes.data.length} saved` : 'Dishes I cook', 'bg-snack'],
    ['/discover/grocery', 'basket', 'Shopping list', left == null ? ' ' : left ? `${left} left to buy` : 'Nothing to buy', 'bg-lunch text-white'],
  ];
  return (
    <div className="mx-auto max-w-3xl"><PageHeader title="What shall we cook?" />
      {planned.length > 0 && <section className="mb-5"><h2 className="mb-2 text-lg font-black">On today’s plan</h2><ul className="grid gap-2">{planned.map((m) => <li key={m._id}><Link href="/discover/planner" className="press flex items-center gap-3 rounded-card bg-surface p-3"><Plate names={names(m.recipe)} className="size-16 shrink-0" /><span className="min-w-0 flex-1"><span className="block text-sm text-muted">{MEAL_LABEL[m.mealType]}</span><span className="block font-extrabold leading-tight">{m.recipe.name}</span></span><ChevronRight size={22} className="text-muted" aria-hidden /></Link></li>)}</ul></section>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">{TILES.map(([href, art, t, s, c]) => <Link key={href} href={href} className={cx('press flex min-h-48 flex-col items-center justify-center rounded-card p-4 text-center', c)}><Picture name={art} className="size-20" /><span className="mt-3 text-lg font-black leading-tight">{t}</span><span className="text-sm">{s}</span></Link>)}</div>
      {!me.ai && <p className="mt-4 rounded-card bg-sunk p-5 text-muted"><strong className="font-extrabold text-ink">Meal ideas aren’t switched on yet.</strong> They need a Gemini key from the owner of this app. Your own recipes, plan and shopping list work now.</p>}
    </div>
  );
}
