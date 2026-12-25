'use client';
import { X } from 'lucide-react';
import { DayChart } from '@/components/charts';
import { Button, Card, CardHead, IconButton, Load, More, PageHeader, useAction } from '@/components/ui';
import { glasses, OtherAmount, WaterGlasses } from '@/components/water';
import { send, useApi, useToday } from '@/lib/client';
import { addDays } from '@/lib/dates';
import { fmtWater, fromMl, waterUnit } from '@/lib/units';

export default function Water() {
  const day = useToday();
  const q = useApi(day && `/api/dashboard?day=${day}`);
  const h = useApi(day && `/api/history?from=${addDays(day, -6)}&to=${day}`);
  const [run] = useAction();
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title="Water" back="/home" />
      <Load q={q}>{(d) => { const p = d.user.preferences; const u = p.unitSystem; return (
        <div className="grid gap-4">
          <Card><CardHead title={`${glasses(d.water, p)} today`} /><WaterGlasses water={d.water} prefs={p} day={day} /></Card>
          <Card><CardHead title="A different amount" /><OtherAmount prefs={p} day={day} /></Card>
          <Card><CardHead title="Last seven days" /><Load q={h}>{(x) => <DayChart label="Water per day for the last seven days" color="var(--color-water)" unit={waterUnit(u)} goal={fromMl(p.waterGoalMl, u)} data={x.days.map((r) => ({ day: r.day, value: r.waterMl ? fromMl(r.waterMl, u) : null }))} />}</Load>
            {d.water.entries.length > 0 && <More label="Fix today’s drinks"><ul>{[...d.water.entries].reverse().map((w) => <li key={w._id} className="flex items-center gap-3 border-b border-line py-1 last:border-0"><span className="tnum flex-1 font-bold">{fmtWater(w.amountMl, u)}</span><span className="tnum text-sm text-muted">{new Date(w.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><IconButton label={`Remove ${fmtWater(w.amountMl, u)}`} icon={X} onClick={() => run(w._id, () => send('DELETE', `/api/water/${w._id}`), 'Entry removed')} /></li>)}</ul></More>}</Card>
          <Button href="/profile#water" variant="outline">Change my goal or glass size</Button>
          <p className="px-1 text-sm text-muted">The goal is yours to choose. It isn’t medical advice, and needs vary with weather, activity and health.</p>
        </div>); }}</Load></div>
  );
}
