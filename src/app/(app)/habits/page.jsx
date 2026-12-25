'use client';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, cx, Field, IconButton, Load, More, PageHeader, Switch, useAction } from '@/components/ui';
import { send, useApi, useToday } from '@/lib/client';
import { formatDay } from '@/lib/dates';

export default function Habits() {
  const day = useToday();
  const q = useApi(day && `/api/habits?day=${day}`);
  const d0 = (i) => q.data.week[i];
  const [name, setName] = useState('');
  const [run, busy] = useAction();
  const post = (key, data, done) => run(key, () => send('POST', '/api/habits', { day, ...data }), done);
  const check = (h, i) => run(h.id + (d0(i)), () => send('POST', '/api/habits', { action: 'check', id: h.id, day: d0(i), completed: !h.week[i] }));
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title="Habits" back="/more" />
      <Load q={q}>{(d) => (
        <div className="grid gap-4">
          {d.habits.some((h) => h.enabled) ? <ul className="grid gap-2">{d.habits.filter((h) => h.enabled).map((h) => { const i = d.week.indexOf(day); const done = h.week[i]; const n = h.week.filter(Boolean).length; return (
            <li key={h.id}><button type="button" aria-pressed={done} disabled={busy === h.id + day} onClick={() => check(h, i)} className={cx('press flex min-h-18 w-full items-center gap-4 rounded-card px-4 py-3 text-left', done ? 'bg-leaf-soft' : 'bg-surface hover:bg-sunk')}>
              <span className={cx('grid size-11 shrink-0 place-items-center rounded-full border-3 transition-colors', done ? 'border-leaf bg-leaf text-white' : 'border-dashed border-leaf')}>{done && <Check size={24} strokeWidth={3.5} aria-hidden />}</span>
              <span className="min-w-0 flex-1"><span className="block text-lg font-extrabold leading-tight">{h.name}</span><span className="tnum text-sm text-muted">{h.streak > 1 ? `${h.streak} days in a row` : n ? `${n} ${n === 1 ? 'day' : 'days'} this week` : 'Tap when you’ve done it'}</span></span></button></li>); })}</ul> : <p className="text-muted">Choose a habit to begin.</p>}
          {d.habits.some((h) => h.enabled) && <Card className="py-3"><More label="Other days this week"><ul>{d.habits.filter((h) => h.enabled).map((h) => (
              <li key={h.id} className="border-b border-line py-3 last:border-0"><p className="font-extrabold">{h.name}</p>
                <div className="mt-2 grid grid-cols-7 gap-1">{d.week.map((w, i) => <button key={w} type="button" disabled={w > day} aria-pressed={h.week[i]} aria-label={`${h.name}, ${formatDay(w)}`} onClick={() => check(h, i)} className="flex min-h-14 flex-col items-center gap-1 rounded-xl py-1 text-sm font-bold text-muted enabled:hover:bg-sunk disabled:opacity-40"><span className={cx(w === day && 'text-leaf-deep')}>{formatDay(w, { weekday: 'narrow' })}</span><span className={cx('grid size-8 place-items-center rounded-full border-2 transition-colors', h.week[i] ? 'border-leaf bg-leaf text-white' : 'border-edge')}>{h.week[i] && <Check size={16} strokeWidth={3} aria-hidden />}</span></button>)}</div></li>))}</ul></More></Card>}
          <Card className="py-3"><More label="Choose my habits" open={!d.habits.some((h) => h.enabled)}>
            <form className="mb-3 flex items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await post('new', { action: 'create', name }, 'Habit added')) setName(''); }}><Field label="New habit" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Read before bed" className="flex-1" /><Button type="submit" variant="soft" icon={Plus} busy={busy === 'new'}>Add</Button></form>
            {d.habits.map((h) => <div key={h.id} className="flex items-center gap-1 border-b border-line last:border-0"><div className="flex-1"><Switch label={h.name} checked={h.enabled} onChange={(enabled) => post(h.id, { action: 'toggle', id: h.id, enabled })} /></div>{h.custom && <IconButton label={`Delete ${h.name} and its history`} icon={Trash2} onClick={() => window.confirm(`Delete “${h.name}” and its history?`) && post(h.id, { action: 'remove', id: h.id }, 'Habit deleted')} />}</div>)}
          </More></Card>
        </div>)}</Load></div>
  );
}
