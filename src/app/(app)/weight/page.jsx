'use client';
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DayChart } from '@/components/charts';
import { Button, Card, CardHead, Empty, Field, IconButton, Load, PageHeader, Segmented, useAction } from '@/components/ui';
import { Plate } from '@/components/visuals';
import { send, useApi, useToday } from '@/lib/client';
import { addDays, formatDay } from '@/lib/dates';
import { fromKg, nf, toKg, weightUnit } from '@/lib/units';

function Form({ entry, today, unit, onDone }) {
  const [w, setW] = useState(entry ? fromKg(entry.weightKg, unit) : '');
  const [day, setDay] = useState(entry?.day ?? today);
  const [run, busy] = useAction();
  return <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); run('s', async () => { await send(entry ? 'PATCH' : 'POST', `/api/weight${entry ? `/${entry._id}` : ''}`, { day, weightKg: toKg(Number(w), unit) }); if (!entry) setW(''); onDone?.(); }, 'Weight saved'); }}><div className="grid grid-cols-2 gap-3"><Field label="Weight" type="number" inputMode="decimal" step="any" min={fromKg(20, unit)} max={fromKg(400, unit)} required suffix={weightUnit(unit)} value={w} onChange={(e) => setW(e.target.value)} /><Field label="Day" type="date" max={today} required value={day} onChange={(e) => setDay(e.target.value)} /></div><div className="flex gap-2"><Button type="submit" busy={busy === 's'} className="flex-1">Save</Button>{entry && <Button variant="ghost" onClick={onDone}>Cancel</Button>}</div></form>;
}
export default function Weight() {
  const today = useToday();
  const q = useApi('/api/weight');
  const unit = useApi('/api/me').data?.preferences.unitSystem;
  const [span, setSpan] = useState(30);
  const [edit, setEdit] = useState(null);
  const [run] = useAction();
  if (!today || !unit) return <Load q={{}} />;
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title="Weight" back="/more" note="It goes up and down for many reasons. Add it only if that helps you." />
      <Load q={q}>{(list) => { const shown = list.filter((e) => e.day > addDays(today, -span)).reverse(); return (
        <div className="grid gap-4"><div className="grid gap-4"><Card><CardHead title="Add today’s weight" /><Form today={today} unit={unit} /></Card>
          <Card><div className="mb-4"><Segmented label="Range" value={span} onChange={setSpan} options={[[7, 'Week'], [30, 'Month'], [365, 'Year']]} /></div>{shown.length > 1 ? <DayChart key={span} type="line" label="Weight over time" unit={weightUnit(unit)} data={shown.map((e) => ({ id: e._id, day: e.day, value: fromKg(e.weightKg, unit) }))} /> : <Empty art={<Plate className="w-20" />} title="Not enough entries for a chart">Two or more entries in this period will draw a line here.</Empty>}</Card></div>
          <Card><CardHead title="History" />{list.length ? <ul>{list.map((e) => <li key={e._id} className="border-b border-line py-1.5 last:border-0">{edit === e._id ? <Form entry={e} today={today} unit={unit} onDone={() => setEdit(null)} /> : <div className="flex items-center"><span className="flex-1 text-muted">{formatDay(e.day, { weekday: 'short', day: 'numeric', month: 'short' })}</span><span className="tnum mr-2 font-semibold">{nf(fromKg(e.weightKg, unit), 1)} {weightUnit(unit)}</span><IconButton label="Edit" icon={Pencil} size={18} onClick={() => setEdit(e._id)} /><IconButton label="Delete" icon={Trash2} size={18} onClick={() => run('d', () => send('DELETE', `/api/weight/${e._id}`), 'Entry deleted')} /></div>}</li>)}</ul> : <p className="text-muted">Your entries will be listed here.</p>}</Card></div>); }}</Load></div>
  );
}
