'use client';
import { Bike, Dumbbell, Footprints, Pencil, PersonStanding, Trash2, Zap } from 'lucide-react';
import { useState } from 'react';
import { Choices, Group } from '@/components/preferences';
import { Button, Card, CardHead, Empty, Field, IconButton, Load, PageHeader, useAction } from '@/components/ui';
import { send, useApi, useToday } from '@/lib/client';
import { formatDay, weekStart } from '@/lib/dates';
import { distanceUnit, fromKm, nf, toKm } from '@/lib/units';

const TYPES = [['walking', 'Walking', Footprints], ['running', 'Running', Zap], ['cycling', 'Cycling', Bike], ['gym', 'Gym', Dumbbell], ['other', 'Other', PersonStanding]];
function Form({ entry, today, unit, onDone }) {
  const [f, setF] = useState({ activityType: entry?.activityType ?? 'walking', label: entry?.label ?? '', durationMinutes: entry?.durationMinutes ?? '', distance: entry?.distanceKm != null ? fromKm(entry.distanceKm, unit) : '', day: entry?.day ?? today });
  const [run, busy] = useAction();
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const save = (e) => { e.preventDefault(); run('s', async () => { const { distance, ...d } = f; await send(entry ? 'PATCH' : 'POST', `/api/activity${entry ? `/${entry._id}` : ''}`, { ...d, distanceKm: distance === '' ? null : toKm(Number(distance), unit) }); if (!entry) setF({ ...f, label: '', durationMinutes: '', distance: '' }); onDone?.(); }, entry ? 'Activity updated' : 'Activity saved'); };
  return <form onSubmit={save} className="grid gap-4"><Group legend="Kind"><Choices options={TYPES.map(([v, t]) => [v, t])} value={f.activityType} onChange={(v) => setF({ ...f, activityType: v })} /></Group>{f.activityType === 'other' && <Field label="Its name" maxLength={60} {...bind('label')} placeholder="Swimming" />}<div className="grid grid-cols-2 gap-3"><Field label="How long?" type="number" min={1} max={1440} required suffix="min" {...bind('durationMinutes')} /><Field label="How far? (optional)" type="number" min={0} step="any" suffix={distanceUnit(unit)} {...bind('distance')} /></div><Field label="Day" type="date" required max={today} {...bind('day')} /><div className="flex gap-2"><Button type="submit" busy={busy === 's'} className="flex-1">{entry ? 'Save changes' : 'Save'}</Button>{entry && <Button variant="ghost" onClick={onDone}>Cancel</Button>}</div></form>;
}
export default function Activity() {
  const today = useToday();
  const q = useApi('/api/activity');
  const unit = useApi('/api/me').data?.preferences.unitSystem;
  const [edit, setEdit] = useState(null);
  const [run] = useAction();
  if (!today || !unit) return <Load q={{}} />;
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title="Moving" back="/more" note="This never changes your calorie numbers." />
      <div className="grid gap-4"><Card><CardHead title="What did you do?" /><Form today={today} unit={unit} /></Card>
        <Card><Load q={q}>{(list) => { const week = list.filter((a) => a.day >= weekStart(today)); return <><CardHead title="History" /><p className="mb-2 text-muted">This week: <span className="tnum font-semibold text-ink">{nf(week.reduce((s, a) => s + a.durationMinutes, 0))} minutes</span></p>{list.length ? <ul>{list.map((a) => { const [, t, Icon] = TYPES.find(([v]) => v === a.activityType); return <li key={a._id} className="border-b border-line py-2 last:border-0">{edit === a._id ? <Form entry={a} today={today} unit={unit} onDone={() => setEdit(null)} /> : <div className="flex items-center gap-3"><Icon size={22} className="shrink-0 text-leaf" aria-hidden /><div className="min-w-0 flex-1"><p className="font-semibold">{a.label || t}</p><p className="tnum text-sm text-muted">{formatDay(a.day, { weekday: 'short', day: 'numeric', month: 'short' })}, {a.durationMinutes} min{a.distanceKm ? `, ${nf(fromKm(a.distanceKm, unit), 1)} ${distanceUnit(unit)}` : ''}</p></div><IconButton label="Edit" icon={Pencil} size={18} onClick={() => setEdit(a._id)} /><IconButton label="Delete" icon={Trash2} size={18} onClick={() => run('d', () => send('DELETE', `/api/activity/${a._id}`), 'Activity deleted')} /></div>}</li>; })}</ul> : <Empty art={<Footprints size={48} strokeWidth={1.4} className="text-leaf" aria-hidden />} title="No activity yet">A short walk counts. Add anything you’d like to remember.</Empty>}</>; }}</Load></Card></div></div>
  );
}
