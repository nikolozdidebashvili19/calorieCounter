'use client';
import { useState } from 'react';
import { logout } from '@/app/actions';
import { send } from '@/lib/client';
import { toDay } from '@/lib/dates';
import { Consent } from './auth-form';
import { DietFields, EnergyCalculator } from './preferences';
import { Button, Field, Notice } from './ui';

const STEPS = ['About you', 'Is there anything you don’t eat?', 'Do you want a daily goal?'];
export default function Onboarding({ user }) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState(user.preferences);
  const [dob, setDob] = useState(user.dateOfBirth ?? '');
  const [consent, setConsent] = useState(user.consented);
  const [me, setMe] = useState(user);
  const [calc, setCalc] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (v) => setP((x) => ({ ...x, ...v }));
  const last = step === STEPS.length - 1;

  const next = async (e) => {
    e.preventDefault(); setError(null); setBusy(true);
    try {
      const { macroGoals: _m, ...preferences } = p;
      setMe(await send('PATCH', '/api/me', { dateOfBirth: dob, ...(consent && { consent: true }), preferences: { ...preferences, calorieGoal: preferences.calorieGoal || null }, ...(last && { onboarded: true }) }, { silent: true }));
      if (last) { window.location.assign('/home'); return; }
      setStep(step + 1); window.scrollTo(0, 0);
    } catch (x) { setError(x.message.replace(/^[\w.]+: /, '')); }
    setBusy(false);
  };
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 pb-10 pt-8">
      <div className="mb-8 flex items-center gap-4">
        <div role="progressbar" aria-label="Setup progress" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} className="h-2 flex-1 overflow-hidden rounded-full bg-sunk"><div className="h-full rounded-full bg-leaf transition-[width] duration-300" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <form action={logout}><button className="min-h-9 text-sm font-semibold text-muted hover:underline">Sign out</button></form>
      </div>
      <form onSubmit={next}>
        <h1 className="mb-6 text-3xl font-black tracking-tight">{step === 0 ? `Hi ${user.name}, nice to meet you` : STEPS[step]}</h1>
        <div className="grid gap-6">
          {step === 0 && <>
            <Field label="Date of birth" type="date" required max={toDay()} value={dob} onChange={(e) => setDob(e.target.value)} hint="So our suggestions fit your age." />
            {!user.consented && <Consent checked={consent} onChange={(e) => setConsent(e.target.checked)} />}
          </>}
          {step === 1 && <DietFields p={p} set={set} />}
          {step === 2 && <>
            <Field label="Calories a day (optional)" type="number" inputMode="numeric" min={me.minimumGoal} max={6000} suffix="calories" value={p.calorieGoal ?? ''} onChange={(e) => set({ calorieGoal: e.target.value ? Number(e.target.value) : null })} hint="You can skip this. You can always add a goal later in Settings." />
            {me.isAdult && (calc ? <EnergyCalculator p={p} onUse={(c) => { set({ calorieGoal: c }); setCalc(false); }} /> : <Button variant="soft" onClick={() => setCalc(true)}>Help me estimate</Button>)}
          </>}
          {error && <Notice tone="error">{error}</Notice>}
          <div className="flex gap-3">{step > 0 && <Button variant="outline" onClick={() => { setError(null); setStep(step - 1); }}>Back</Button>}<Button type="submit" busy={busy} className="flex-1">{last ? 'Start' : 'Continue'}</Button></div>
        </div>
      </form>
    </main>
  );
}
