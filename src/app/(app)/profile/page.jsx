'use client';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { logout } from '@/app/actions';
import { ACTIVITY, Choices, DietFields, EnergyCalculator, Group, LANGUAGES, NotifyFields, WaterFields } from '@/components/preferences';
import { Button, Card, Field, Load, More, Notice, PageHeader, useAction } from '@/components/ui';
import { send, useApi } from '@/lib/client';
import { toDay } from '@/lib/dates';

function Section({ id, title, summary, me, children }) {
  const [draft, setDraft] = useState({});
  const [run, busy] = useAction();
  const ref = useRef(null);
  const p = { ...me.preferences, ...draft };
  const dirty = Object.keys(draft).length > 0;
  useEffect(() => { if (window.location.hash === `#${id}`) { ref.current.open = true; ref.current.scrollIntoView({ block: 'start' }); } }, [id]);
  const save = async (e) => {
    e.preventDefault();
    const { name, dateOfBirth, ...preferences } = draft;
    if (await run('s', () => send('PATCH', '/api/me', { ...(name && { name }), ...(dateOfBirth && { dateOfBirth }), ...(Object.keys(preferences).length && { preferences }) }), 'Saved')) setDraft({});
  };
  return (
    <details ref={ref} id={id} className="group scroll-mt-4 border-b border-line last:border-0">
      <summary className="flex min-h-16 list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1"><span className="block font-bold">{title}</span><span className="block truncate text-sm text-muted">{summary}</span></span><ChevronDown size={20} className="text-muted transition-transform group-open:rotate-180" aria-hidden /></summary>
      <form onSubmit={save} className="grid gap-5 pb-6 pt-1">{children({ p, draft, set: (v) => setDraft((d) => ({ ...d, ...v })) })}<Button type="submit" disabled={!dirty} busy={busy === 's'}>Save</Button></form>
    </details>
  );
}
const MACROS = [['protein', 'Protein'], ['carbohydrates', 'Carbs'], ['fat', 'Fat'], ['fiber', 'Fiber']];
function Privacy({ email }) {
  const [mode, setMode] = useState(null);
  const [typed, setTyped] = useState('');
  const [run, busy] = useAction();
  const go = (e) => { e.preventDefault(); run('x', async () => { await send('DELETE', `/api/me?scope=${mode}`); if (mode === 'account') { await logout(); window.location.assign('/login'); } setMode(null); setTyped(''); }, mode === 'data' ? 'Your tracked data was deleted' : null); };
  return (
    <div className="grid gap-4">
      <p className="text-muted">Only you can see your meals and photos. Meal photos load only while you’re signed in; fridge and menu photos are never stored. AI features send the photo or question, plus the relevant data, to Google Gemini.</p>
      {mode ? <form onSubmit={go} className="grid gap-4 rounded-2xl bg-danger-soft p-4"><p className="font-semibold text-danger">{mode === 'data' ? 'This permanently deletes your meals, photos, recipes, plans, lists, water, habits, activity and weight history. Your account and settings stay.' : 'This permanently deletes your account and everything in it.'} It can’t be undone.</p><Field label={`Type ${email} to confirm`} autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} /><div className="flex flex-wrap gap-2"><Button type="submit" variant="danger" busy={busy === 'x'} disabled={typed.trim().toLowerCase() !== email}>{mode === 'data' ? 'Delete my data' : 'Delete my account'}</Button><Button variant="outline" onClick={() => setMode(null)}>Cancel</Button></div></form>
        : <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setMode('data')}>Delete tracked data</Button><Button variant="danger-ghost" onClick={() => setMode('account')}>Delete account</Button></div>}
    </div>
  );
}
export default function Profile() {
  const q = useApi('/api/me');
  const [calc, setCalc] = useState(false);
  return (
    <div className="mx-auto max-w-2xl"><Load q={q}>{(me) => { const pr = me.preferences; return (
      <><PageHeader title="Settings" back="/more" />
        <div className="grid gap-4">
          <Card className="py-1">
            <Section id="personal" title="About me" summary={`${me.name}, ${me.email}`} me={me}>{({ p, draft, set }) => <><Field label="First name" required maxLength={60} value={draft.name ?? me.name} onChange={(e) => set({ name: e.target.value })} /><Field label="Date of birth" type="date" max={toDay()} required value={draft.dateOfBirth ?? me.dateOfBirth} onChange={(e) => set({ dateOfBirth: e.target.value })} /><Group legend="Typical day"><Choices options={ACTIVITY} value={p.activityLevel} onChange={(v) => set({ activityLevel: v })} /></Group></>}</Section>
            <Section id="goals" title="My daily goal" summary={pr.calorieGoal ? `${pr.calorieGoal.toLocaleString('en')} calories a day` : 'No goal set'} me={me}>{({ p, set }) => <>
              <Field label="Daily calorie goal (optional)" type="number" min={me.minimumGoal} max={6000} suffix="calories" value={p.calorieGoal ?? ''} onChange={(e) => set({ calorieGoal: e.target.value ? Number(e.target.value) : null })} hint="Leave empty to track without a goal." />
              {me.isAdult && (calc ? <EnergyCalculator p={p} onUse={(c) => { set({ calorieGoal: c }); setCalc(false); }} /> : <Button variant="soft" onClick={() => setCalc(true)}>Help me estimate</Button>)}
              <More label="Protein, carbs, fat and fiber"><Group legend="Grams a day" hint="Leave a field empty to use the suggested amount."><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{MACROS.map(([k, t]) => <Field key={k} label={t} type="number" min={1} suffix="g" placeholder={String(me.macroTargets[k])} value={p.macroGoals?.[k] ?? ''} onChange={(e) => set({ macroGoals: { ...p.macroGoals, [k]: e.target.value ? Number(e.target.value) : null } })} />)}</div></Group></More></>}</Section>
            <Section id="food" title="Allergies and diet" summary={[...pr.dietaryPreferences, ...pr.allergies.map((a) => `no ${a.toLowerCase()}`)].join(', ') || 'Nothing to avoid'} me={me}>{({ p, set }) => <DietFields p={p} set={set} />}</Section>
            <Section id="water" title="Water" summary="Daily goal and glass size" me={me}>{({ p, set }) => <WaterFields p={p} set={set} />}</Section>
            <Section id="notifications" title="Reminders" summary="For water, meals and habits" me={me}>{({ p, set }) => <NotifyFields p={p} set={set} />}</Section>
            <Section id="settings" title="Language and units" summary={`${pr.language}, ${pr.unitSystem}`} me={me}>{({ p, set }) => <><Field as="select" label="Language for recipes and AI answers" value={p.language} onChange={(e) => set({ language: e.target.value })}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</Field><Group legend="Measurements"><Choices options={[['metric', 'Metric (kg, ml)'], ['imperial', 'Imperial (lb, fl oz)']]} value={p.unitSystem} onChange={(v) => set({ unitSystem: v })} /></Group></>}</Section>
          </Card>
          <Card className="py-3"><More label="Privacy and deleting my data"><Privacy email={me.email} /></More></Card>
          <Notice>IMG-Calorie supports everyday awareness and isn’t medical advice. If food or tracking starts to feel stressful, it’s fine to pause, and a doctor or dietitian can help.</Notice>
        </div></>); }}</Load></div>
  );
}
