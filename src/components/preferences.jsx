'use client';
import { Plus, X } from 'lucide-react';
import { useId, useState } from 'react';
import { send } from '@/lib/client';
import { COMMON_ALLERGIES, DIET_OPTIONS } from '@/lib/restrictions';
import { fromMl, nf, toMl, waterUnit } from '@/lib/units';
import { Button, Chip, Field, More, Notice, Switch } from './ui';

export const LANGUAGES = ['English', 'Georgian', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Turkish', 'Ukrainian', 'Russian', 'Arabic'];
export const ACTIVITY = [['sedentary', 'Mostly sitting'], ['light', 'Lightly active'], ['moderate', 'Moderately active'], ['very', 'Very active']];
export const NOTIFY = [['water', 'Water reminders'], ['meals', 'Meal reminders'], ['summary', 'Daily summary'], ['habits', 'Habit reminders']];
const flip = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export const Group = ({ legend, children, hint }) => <fieldset className="min-w-0"><legend className="mb-2 font-semibold">{legend}</legend>{hint && <p className="-mt-1 mb-2 text-sm text-muted">{hint}</p>}{children}</fieldset>;
export function Choices({ options, value, onChange, multi }) {
  return <div className="flex flex-wrap gap-2">{options.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; const on = multi ? value.includes(v) : value === v; return <Chip key={v} on={on} onClick={() => onChange(multi ? flip(value, v) : v)}>{t}</Chip>; })}</div>;
}
export function TagInput({ label, value, onChange, placeholder }) {
  const [t, setT] = useState('');
  const id = useId();
  const add = () => { const v = t.trim().slice(0, 60); if (v && !value.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...value, v]); setT(''); };
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <div className="flex gap-2"><input id={id} className="field" value={t} placeholder={placeholder} onChange={(e) => setT(e.target.value)} onBlur={add} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><Button variant="soft" icon={Plus} onClick={add}>Add</Button></div>
      {value.length > 0 && <ul className="mt-2 flex flex-wrap gap-2">{value.map((v) => <li key={v} className="flex items-center rounded-full bg-sunk pl-3.5 text-sm font-semibold">{v}<button type="button" aria-label={`Remove ${v}`} className="grid size-9 place-items-center" onClick={() => onChange(value.filter((x) => x !== v))}><X size={15} /></button></li>)}</ul>}
    </div>
  );
}
export function DietFields({ p, set }) {
  const custom = p.allergies.filter((a) => !COMMON_ALLERGIES.includes(a));
  return (
    <>
      <Group legend="How do you eat?"><Choices multi options={DIET_OPTIONS} value={p.dietaryPreferences.length ? p.dietaryPreferences : ['none']} onChange={(v) => set({ dietaryPreferences: v.at(-1) === 'none' ? [] : v.filter((x) => x !== 'none') })} /></Group>
      <Group legend="Allergies" hint="We leave out recipes that list these. Always check labels yourself."><Choices multi options={COMMON_ALLERGIES} value={p.allergies} onChange={(v) => set({ allergies: v })} /></Group>
      <More label="Something else I avoid"><div className="grid gap-5">
      <Field label="About your diet" value={p.customDiet} maxLength={200} placeholder="For example: halal, low spice" onChange={(e) => set({ customDiet: e.target.value })} />
      <TagInput label="Other allergies" value={custom} placeholder="For example: kiwi" onChange={(v) => set({ allergies: [...p.allergies.filter((a) => COMMON_ALLERGIES.includes(a)), ...v] })} />
      <TagInput label="Foods to avoid" value={p.avoidFoods} placeholder="For example: mushrooms" onChange={(v) => set({ avoidFoods: v })} /></div></More>
    </>
  );
}
export function WaterFields({ p, set }) {
  const u = p.unitSystem;
  const bind = (k) => ({ type: 'number', inputMode: 'decimal', min: 1, defaultValue: fromMl(p[k], u), suffix: waterUnit(u), onChange: (e) => e.target.value > 0 && set({ [k]: toMl(e.target.value, u) }) });
  return <div key={u} className="grid grid-cols-2 gap-4"><Field label="Daily water goal" {...bind('waterGoalMl')} /><Field label="Your glass size" {...bind('preferredCupSizeMl')} /></div>;
}
export function NotifyFields({ p, set }) {
  const [blocked, setBlocked] = useState(false);
  const n = p.notifications;
  const change = (k, v) => set({ notifications: { ...n, [k]: { ...n[k], ...v } } });
  const toggle = async (k, enabled) => {
    if (enabled) {
      if (typeof Notification === 'undefined' || (await Notification.requestPermission()) !== 'granted') { setBlocked(true); return; }
      setBlocked(false);
    }
    change(k, { enabled });
  };
  return (
    <div className="grid gap-1">
      {blocked && <Notice tone="warn">Your browser is blocking notifications. Allow them for this site, then switch the reminder on again.</Notice>}
      {NOTIFY.map(([k, label]) => (
        <div key={k} className="border-b border-line py-1 last:border-0">
          <Switch label={label} checked={n[k].enabled} onChange={(v) => toggle(k, v)} />
          {n[k].enabled && <div className="flex flex-wrap gap-2 pb-3">{n[k].times.map((t, i) => <span key={i} className="flex items-center rounded-xl border border-edge bg-surface pl-2"><input aria-label={`${label} time ${i + 1}`} type="time" required value={t} onChange={(e) => e.target.value && change(k, { times: n[k].times.map((x, j) => (j === i ? e.target.value : x)) })} className="h-10 bg-transparent" /><button type="button" aria-label={`Remove ${t}`} className="grid size-10 place-items-center text-muted" onClick={() => change(k, { times: n[k].times.filter((_, j) => j !== i) })}><X size={16} /></button></span>)}{n[k].times.length < 12 && <Button size="sm" variant="ghost" icon={Plus} onClick={() => change(k, { times: [...n[k].times, '12:00'] })}>Add time</Button>}</div>}
        </div>
      ))}
      <p className="pt-2 text-sm text-muted">Reminders appear while IMG-Calorie is open in a tab or installed on your device.</p>
    </div>
  );
}
/** Optional maintenance estimate. Shown to adults only; the server enforces it too. */
export function EnergyCalculator({ p, onUse }) {
  const [f, setF] = useState({ sex: '', weightKg: '', heightCm: '', activity: p.activityLevel });
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const imp = p.unitSystem === 'imperial';
  const ready = f.sex && f.weightKg > 0 && f.heightCm > 0;
  // Lives inside other forms, so it is a group with a button rather than a nested form.
  const go = async () => {
    setBusy(true);
    try { setR(await send('POST', '/api/energy', { ...f, weightKg: imp ? f.weightKg / 2.20462 : f.weightKg, heightCm: imp ? f.heightCm * 2.54 : f.heightCm }, { silent: true })); } catch (x) { setR({ error: x.message }); } finally { setBusy(false); }
  };
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  return (
    <div role="group" aria-label="Energy estimate" className="grid gap-4 rounded-2xl bg-sunk p-4">
      <p className="text-sm text-muted">Estimates the energy that keeps your weight steady (Mifflin-St Jeor equation). These details aren’t saved.</p>
      <div className="grid grid-cols-2 gap-3">
        <Field as="select" label="Formula" {...bind('sex')}><option value="" disabled>Choose</option><option value="female">Female</option><option value="male">Male</option></Field>
        <Field as="select" label="Activity" {...bind('activity')}>{ACTIVITY.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Field>
        <Field label="Weight" type="number" step="any" suffix={imp ? 'lb' : 'kg'} {...bind('weightKg')} /><Field label="Height" type="number" step="any" suffix={imp ? 'in' : 'cm'} {...bind('heightCm')} />
      </div>
      <Button variant="outline" busy={busy} disabled={!ready} onClick={go}>Estimate</Button>
      {r?.error && <Notice tone="error">{r.error}</Notice>}
      {r?.calories && <div className="flex items-center justify-between gap-3"><p>About <strong className="tnum">{nf(r.calories)} calories</strong> a day</p><Button size="sm" onClick={() => onUse(r.calories)}>Use as goal</Button></div>}
    </div>
  );
}
