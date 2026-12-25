'use client';
import { Check, ChevronRight, Footprints, LogOut, MessageCircle, Scale, Settings } from 'lucide-react';
import Link from 'next/link';
import { logout } from '@/app/actions';
import { Button, cx, PageHeader } from '@/components/ui';
import { useApi } from '@/lib/client';

const ROWS = [
  ['/habits', 'Habits', 'Small things you want to do each day', Check, 'bg-breakfast text-ink'],
  ['/activity', 'Moving', 'Walks, workouts and sport', Footprints, 'bg-lunch text-white'],
  ['/weight', 'Weight', 'Only if it helps you', Scale, 'bg-dinner text-white'],
  ['/assistant', 'Ask a question', 'About your food and your week', MessageCircle, 'bg-water text-white'],
  ['/profile', 'Settings', 'Goals, allergies, reminders and your account', Settings, 'bg-sunk text-ink'],
];
export default function MorePage() {
  const me = useApi('/api/me').data;
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title="More" />
      <ul className="grid gap-2">{ROWS.map(([href, t, s, Icon, color]) => <li key={href}><Link href={href} className="press flex min-h-20 items-center gap-4 rounded-card bg-surface px-4 py-3 hover:bg-sunk"><span className={cx('grid size-13 shrink-0 place-items-center rounded-full', color)}><Icon size={25} strokeWidth={2.4} aria-hidden /></span><span className="min-w-0 flex-1"><span className="block text-lg font-extrabold leading-tight">{t}</span><span className="block text-sm text-muted">{href === '/assistant' && me && !me.ai ? 'Not switched on yet' : s}</span></span><ChevronRight size={22} className="text-muted" aria-hidden /></Link></li>)}</ul>
      <form action={logout} className="mt-6"><Button type="submit" variant="outline" icon={LogOut} className="w-full">Sign out</Button></form>
    </div>
  );
}
