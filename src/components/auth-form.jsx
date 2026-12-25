'use client';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { google, login } from '@/app/actions';
import { Button, Field, Notice } from './ui';

const Google = () => <form action={google}><Button type="submit" variant="outline" className="w-full">Continue with Google</Button><p className="my-5 text-center text-sm text-muted">or use your email</p></form>;
const NOTES = { UsePassword: 'This email already has a password. Sign in with it below.', AccessDenied: 'Google sign-in was cancelled.' };

export function LoginForm({ googleEnabled, error }) {
  const [state, action, busy] = useActionState(login, null);
  return (
    <>
      <h1 className="mb-6 text-3xl font-black tracking-tight">Welcome back</h1>
      {googleEnabled && <Google />}
      <form action={action} className="grid gap-4">
        {(state?.error || error) && <Notice tone="error">{state?.error ?? NOTES[error] ?? 'We couldn’t sign you in. Please try again.'}</Notice>}
        <Field key={state?.email} label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Button type="submit" busy={busy}>Sign in</Button>
      </form>
      <p className="mt-6 text-center text-muted">New here? <Link href="/register" className="font-semibold text-leaf-deep underline">Create an account</Link></p>
    </>
  );
}
export function RegisterForm({ googleEnabled }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.get('name'), email: form.get('email'), password: form.get('password'), consent: form.get('consent') === 'on' }) });
      if (!res.ok) { setError((await res.json()).error.replace(/^\w+: /, '')); setBusy(false); return; }
      const failed = await login(null, form);
      if (failed) { setError(failed.error); setBusy(false); }
    } catch (err) {
      if (err?.digest?.startsWith?.('NEXT_REDIRECT')) throw err;
      setError('We couldn’t reach the server. Check your connection and try again.'); setBusy(false);
    }
  }
  return (
    <>
      <h1 className="mb-6 text-3xl font-black tracking-tight">Create your account</h1>
      {googleEnabled && <Google />}
      <form onSubmit={submit} className="grid gap-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="First name" name="name" autoComplete="given-name" required maxLength={60} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} hint="At least 8 characters." />
        <Consent />
        <Button type="submit" busy={busy}>Create account</Button>
      </form>
      <p className="mt-6 text-center text-muted">Already have an account? <Link href="/login" className="font-semibold text-leaf-deep underline">Sign in</Link></p>
    </>
  );
}
export function Consent(props) {
  return <label className="flex cursor-pointer gap-3 text-sm"><input type="checkbox" name="consent" required className="mt-0.5 size-6 shrink-0" {...props} /><span>I agree that IMG-Calorie stores my profile, meals, photos and habits so it can work for me. When I use an AI feature, my photo and relevant data are sent to Google Gemini. I can delete everything at any time.</span></label>;
}
