'use client';
import { Undo2 } from 'lucide-react';
import { useState } from 'react';
import { send } from '@/lib/client';
import { fmtWater, fromMl, nf, toMl, waterUnit } from '@/lib/units';
import { Button, cx, Field, useAction } from './ui';

const GLASS = 'M4 3h30l-4 40a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3Z';
function Glass({ full }) {
  return <svg viewBox="0 0 38 50" className="w-full max-w-11" aria-hidden><path d={GLASS} fill="var(--color-water-soft)" /><path d="M5 10h28l-3.3 33a3 3 0 0 1-3 3H11.3a3 3 0 0 1-3-3Z" fill="var(--color-water)" className={cx('origin-bottom transition-transform duration-300 ease-out-quint', full ? 'scale-y-100' : 'scale-y-0')} /></svg>;
}
/** One glass per cup of the daily goal. Tapping an empty one adds a cup. */
export function WaterGlasses({ water, prefs, day }) {
  const [run, busy] = useAction();
  const cup = prefs.preferredCupSizeMl;
  const goal = Math.min(16, Math.max(1, Math.ceil(prefs.waterGoalMl / cup - 0.05)));
  const count = water.totalMl / cup;
  const full = Math.min(goal, Math.round(count));
  const last = water.entries.at(-1);
  const add = () => run('add', () => send('POST', '/api/water', { day, amountMl: cup }));
  return (
    <div>
      <div className={cx('grid gap-x-1.5 gap-y-2', goal > 9 ? 'grid-cols-8' : 'auto-cols-fr grid-flow-col')}>
        {Array.from({ length: goal }, (_, i) => i < full
          ? <span key={i} className="grid min-h-14 place-items-center"><Glass full /></span>
          : <button key={i} type="button" aria-label="Add a glass of water" tabIndex={i === full ? 0 : -1} disabled={busy != null} onClick={add} className="press grid min-h-14 place-items-center rounded-lg"><Glass /></button>)}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy != null} onClick={add} className="press min-h-12 rounded-full bg-water px-5 font-extrabold text-white hover:bg-[#1f5878] disabled:opacity-60">Add a glass</button>
        {last && <button type="button" disabled={busy != null} onClick={() => run('undo', () => send('DELETE', `/api/water/${last._id}`))} className="inline-flex min-h-12 items-center gap-1.5 rounded-full px-3 font-bold text-muted hover:bg-sunk"><Undo2 size={18} aria-hidden />Undo</button>}
      </div>
    </div>
  );
}
export const glasses = (water, prefs) => { const n = water.totalMl / prefs.preferredCupSizeMl; const goal = Math.max(1, Math.ceil(prefs.waterGoalMl / prefs.preferredCupSizeMl - 0.05)); return `${nf(Math.round(n))} of ${goal} glasses`; };

export function OtherAmount({ prefs, day }) {
  const [run, busy] = useAction();
  const [custom, setCustom] = useState('');
  const u = prefs.unitSystem;
  const add = (amountMl) => run(amountMl, () => send('POST', '/api/water', { day, amountMl }), 'Water added');
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">{[150, 250, 350, 500].map((a) => <button key={a} type="button" disabled={busy != null} onClick={() => add(a)} className="press tnum min-h-12 rounded-full bg-water-soft px-5 font-extrabold text-[#1d5472] hover:bg-[#cbe0eb] disabled:opacity-60">{fmtWater(a, u)}</button>)}</div>
      <form className="flex items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await add(toMl(custom, u))) setCustom(''); }}><Field label="Your own amount" type="number" inputMode="decimal" step="any" min={fromMl(10, u)} max={fromMl(3000, u)} required suffix={waterUnit(u)} value={custom} onChange={(e) => setCustom(e.target.value)} className="flex-1" /><Button type="submit" variant="soft">Add</Button></form>
    </div>
  );
}
