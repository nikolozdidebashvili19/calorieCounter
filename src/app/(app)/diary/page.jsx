'use client';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { MealList } from '@/components/meals';
import { Button, Card, cx, IconButton, Load, More, PageHeader } from '@/components/ui';
import { MacroBars } from '@/components/visuals';
import { useApi, useToday } from '@/lib/client';
import { addDays, daysFrom, formatDay, isDay, weekStart } from '@/lib/dates';
import { nf } from '@/lib/units';

const shiftMonth = (m, n) => { const d = new Date(`${m}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
function Month({ month, setMonth, day, today, onPick }) {
  const from = weekStart(`${month}-01`);
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1);
  const to = addDays(weekStart(last), 6);
  const q = useApi(`/api/history?from=${from}&to=${to}`);
  const by = new Map((q.data?.days ?? []).map((d) => [d.day, d]));
  const n = (new Date(to) - new Date(from)) / 86_400_000 + 1;
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between"><IconButton label="Previous month" icon={ChevronLeft} onClick={() => setMonth(shiftMonth(month, -1))} /><h2 className="font-bold">{formatDay(`${month}-01`, { month: 'long', year: 'numeric' })}</h2><IconButton label="Next month" icon={ChevronRight} disabled={month >= today.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, 1))} /></div>
      <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted" aria-hidden>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <span key={i} className="py-1">{x}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">{daysFrom(from, n).map((d) => {
        const meals = by.get(d)?.meals; const on = d === day;
        return <button key={d} type="button" disabled={d > today} aria-pressed={on} aria-label={`${formatDay(d)}${meals ? `, ${meals} logged` : ''}`} onClick={() => onPick(d)} className={cx('tnum relative grid h-11 place-items-center rounded-xl text-sm font-medium disabled:opacity-35', on ? 'bg-leaf text-white' : 'hover:bg-sunk', !d.startsWith(month) && !on && 'text-muted', d === today && !on && 'font-bold text-leaf-deep')}>{Number(d.slice(8))}{meals > 0 && <span className={cx('absolute bottom-1.5 size-1.5 rounded-full', on ? 'bg-white' : 'bg-leaf')} />}</button>;
      })}</div>
    </Card>
  );
}
export default function Diary() {
  const today = useToday();
  const asked = useSearchParams().get('day');
  const [picked, setPicked] = useState(null);
  const [month, setMonth] = useState(null);
  const day = picked ?? (today && isDay(asked) && asked <= today ? asked : today);
  const q = useApi(day && `/api/diary?day=${day}`);
  const me = useApi('/api/me').data;
  if (!day) return <Load q={{}} />;
  const go = (d) => { setPicked(d); if (month) setMonth(d.slice(0, 7)); };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : formatDay(day, { weekday: 'short', day: 'numeric', month: 'long' })} back="/insights" />
      <div className="mb-4 flex items-center justify-between gap-2"><IconButton label="Day before" icon={ChevronLeft} size={26} className="bg-surface text-ink" onClick={() => go(addDays(day, -1))} /><Button variant="soft" icon={CalendarDays} aria-expanded={Boolean(month)} onClick={() => setMonth(month ? null : day.slice(0, 7))}>{month ? 'Close calendar' : 'Pick a day'}</Button><IconButton label="Day after" icon={ChevronRight} size={26} className="bg-surface text-ink" disabled={day >= today} onClick={() => go(addDays(day, 1))} /></div>
      <div className="grid gap-4">
        {month && <Month month={month} setMonth={setMonth} day={day} today={today} onPick={go} />}
        <Load q={q}>{(d) => <><MealList entries={d.entries} day={day} today={today} />
          <Card><p className="tnum text-2xl font-black tracking-tight">{nf(d.totals.calories)} calories</p>{me?.preferences.calorieGoal && <p className="text-muted">Your goal is about {nf(me.preferences.calorieGoal)} a day.</p>}{me && <More label="Protein, carbs, fat and fiber" className="mt-1"><MacroBars totals={d.totals} targets={me.macroTargets} /></More>}</Card></>}</Load>
      </div>
    </div>
  );
}
