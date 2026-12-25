'use client';
import { Check, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DayChart } from '@/components/charts';
import { Button, Card, CardHead, cx, IconButton, Load, More, PageHeader, useAction } from '@/components/ui';
import { send, useApi, useToday } from '@/lib/client';
import { addDays, formatDay, weekStart } from '@/lib/dates';
import { fmtWater, fromMl, nf, waterUnit } from '@/lib/units';

const Ranked = ({ list, none }) => (list.length ? <ol>{list.map((x) => <li key={x.name} className="flex justify-between gap-3 border-b border-line py-2.5 last:border-0"><span>{x.name}</span><span className="tnum shrink-0 text-muted">{x.count} {x.count === 1 ? 'time' : 'times'}</span></li>)}</ol> : <p className="text-muted">{none}</p>);
const Fact = ({ children, value }) => <li className="flex justify-between gap-3 border-b border-line py-2.5 last:border-0"><span>{children}</span><span className="tnum shrink-0 font-extrabold">{value}</span></li>;
function Summary({ week, today }) {
  const [text, setText] = useState(null);
  const [run, busy] = useAction();
  return text ? <Card><p className="max-w-[60ch]">{text}</p><p className="mt-2 text-sm text-muted">Written by AI from your numbers.</p></Card>
    : <Button variant="soft" icon={Sparkles} busy={busy === 's'} onClick={() => run('s', async () => setText((await send('POST', '/api/ai/summary', { week, today }, { silent: true })).summary))}>Tell me about my week</Button>;
}
export default function Week() {
  const today = useToday();
  const [offset, setOffset] = useState(0);
  const week = today && addDays(weekStart(today), offset * 7);
  const q = useApi(week && `/api/insights?week=${week}&today=${today}`);
  const me = useApi('/api/me').data;
  const p = me?.preferences;
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title={offset === 0 ? 'Your week' : offset === -1 ? 'Last week' : week ? `Week of ${formatDay(week, { day: 'numeric', month: 'long' })}` : 'Your week'}>
      <div className="flex gap-1"><IconButton label="Week before" icon={ChevronLeft} size={26} className="bg-surface text-ink" onClick={() => setOffset(offset - 1)} /><IconButton label="Week after" icon={ChevronRight} size={26} className="bg-surface text-ink" disabled={offset === 0} onClick={() => setOffset(offset + 1)} /></div></PageHeader>
      <Load q={p ? q : {}}>{(d) => { const u = p.unitSystem; return (
        <div className="grid gap-4">
          <Card><h2 className="text-lg font-extrabold">{d.daysLogged ? `You added food on ${d.daysLogged} ${d.daysLogged === 1 ? 'day' : 'days'}` : 'No food added this week'}</h2><p className="text-muted">Tap a day to look at it.</p>
            <ul className="mt-3 grid grid-cols-7 gap-1">{d.days.map((x) => { const future = x.day > today; const mark = <><span className={cx('text-sm font-extrabold', x.day === today ? 'text-ink' : 'text-muted')}>{formatDay(x.day, { weekday: 'narrow' })}</span><span className={cx('grid aspect-square w-full max-w-11 place-items-center rounded-full font-extrabold', x.meals ? 'bg-leaf text-white' : future ? 'text-muted' : 'border-2 border-dashed border-edge text-muted')}>{x.meals ? <Check size={20} strokeWidth={3.5} aria-hidden /> : Number(x.day.slice(8))}</span></>; const c = 'flex min-h-18 flex-col items-center gap-1 rounded-xl'; return <li key={x.day}>{future ? <span className={c}>{mark}</span> : <Link href={`/diary?day=${x.day}`} aria-label={`${formatDay(x.day)}, ${x.meals ? `${x.meals} ${x.meals === 1 ? 'meal' : 'meals'}` : 'nothing added'}`} className={cx(c, 'press')}>{mark}</Link>}</li>; })}</ul></Card>
          {me.ai && d.mealsLogged > 0 && <Summary key={week} week={week} today={today} />}
          {d.mealsLogged > 0 && <Card><CardHead title="Food" />{d.averageCalories != null && <p className="mb-2 text-muted">About {nf(d.averageCalories)} calories a day.</p>}<DayChart label="Calories per day this week" unit="calories" goal={p.calorieGoal} data={d.days.map((x) => ({ day: x.day, value: x.meals ? x.calories : null }))} /></Card>}
          {d.hydration.daysTracked > 0 && <Card><CardHead title="Water" />{d.hydration.daysReached > 0 && <p className="mb-2 text-muted">You reached your goal on {d.hydration.daysReached} {d.hydration.daysReached === 1 ? 'day' : 'days'}.</p>}<DayChart label="Water per day this week" unit={waterUnit(u)} color="var(--color-water)" goal={fromMl(p.waterGoalMl, u)} data={d.days.map((x) => ({ day: x.day, value: x.waterMl ? fromMl(x.waterMl, u) : null }))} /></Card>}
          <Card className="py-2"><More label="More about this week">
            <ul className="mb-5"><Fact value={d.mealsLogged}>Meals added</Fact>{d.averageProtein != null && <Fact value={`${nf(d.averageProtein)} g`}>Protein, on a usual day</Fact>}{d.averageWaterMl != null && <Fact value={fmtWater(d.averageWaterMl, u)}>Water, on a usual day</Fact>}{d.habits.map((h) => <Fact key={h.name} value={`${h.days} of 7 days`}>{h.name}</Fact>)}</ul>
            <h3 className="mb-1 font-extrabold">What you ate most</h3><Ranked list={d.frequentFoods} none="No meals added this week." />
            {d.frequentRecipes.length > 0 && <><h3 className="mb-1 mt-5 font-extrabold">What you cooked most</h3><Ranked list={d.frequentRecipes} /></>}
          </More></Card>
        </div>); }}</Load></div>
  );
}
