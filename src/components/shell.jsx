'use client';
import { MotionConfig } from 'framer-motion';
import { ChartColumn, CookingPot, House, Menu, Plus } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { SWRConfig } from 'swr';
import { toDay } from '@/lib/dates';
import { useApi } from '@/lib/client';
import { cx, ToastProvider } from './ui';

const NAV = [
  { href: '/home', label: 'Today', Icon: House, own: ['/home', '/water'] },
  { href: '/discover', label: 'Cook', Icon: CookingPot, own: ['/discover', '/scan/fridge'] },
  { href: '/scan', label: 'Add', Icon: Plus, own: ['/scan'], main: true },
  { href: '/insights', label: 'Week', Icon: ChartColumn, own: ['/insights', '/diary'] },
  { href: '/more', label: 'More', Icon: Menu, own: ['/more', '/habits', '/activity', '/weight', '/assistant', '/profile'] },
];

export const MESSAGES = {
  water: ['Time for some water?', 'A sip counts too.', '/water'], meals: ['Want to log a meal?', 'It only takes a moment.', '/scan'],
  summary: ['Your day at a glance', 'See today’s meals and water.', '/home'], habits: ['A look at today’s habits', 'Tick off whatever you got to.', '/habits'],
};
/** Shows due reminders while the app is open in a tab or installed window. */
function Reminders() {
  const { data } = useApi('/api/me');
  const settings = data?.preferences.notifications;
  useEffect(() => {
    if (!settings || typeof Notification === 'undefined') return;
    const tick = async () => {
      if (Notification.permission !== 'granted') return;
      const now = new Date(); const time = now.toTimeString().slice(0, 5); const key = `reminded:${toDay(now)}:${time}`;
      if (localStorage.getItem('reminded') === key) return;
      const due = Object.entries(settings).filter(([k, v]) => MESSAGES[k] && v.enabled && v.times.includes(time));
      if (!due.length) return;
      localStorage.setItem('reminded', key);
      const reg = await navigator.serviceWorker?.register('/sw.js').then(() => navigator.serviceWorker.ready).catch(() => null);
      for (const [k] of due) { const [title, body, url] = MESSAGES[k]; reg?.showNotification(title, { body, icon: '/icon.svg', tag: k, data: { url } }); }
    };
    tick();
    const t = setInterval(tick, 20_000);
    return () => clearInterval(t);
  }, [settings]);
  return null;
}

export default function Shell({ user, children }) {
  const path = usePathname();
  const on = (own) => own.some((h) => path === h || path.startsWith(`${h}/`));
  const current = path.startsWith('/scan/fridge') ? '/discover' : NAV.find((n) => on(n.own))?.href;
  return (
    <SWRConfig value={{ fallback: { '/api/me': user } }}>
      <MotionConfig reducedMotion="user"><ToastProvider>
        <Reminders />
        <a href="#main" className="sr-only z-50 rounded-full bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        <div className="lg:grid lg:grid-cols-[15rem_1fr]">
          <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-t-0 lg:px-4 lg:py-6">
            <Link href="/home" className="mb-8 hidden items-center gap-2.5 px-2 text-lg font-extrabold tracking-tight lg:flex"><img src="/icon.svg" alt="" className="size-9" />IMG-Calorie</Link>
            <ul className="mx-auto flex max-w-lg justify-around lg:block lg:space-y-1">
              {NAV.map(({ href, label, Icon, main }) => {
                const here = current === href;
                return <li key={href} className="flex-1"><Link href={href} aria-current={here ? 'page' : undefined} className={cx('flex min-h-18 flex-col items-center justify-end gap-0.5 rounded-2xl pb-2 text-sm font-extrabold transition-colors lg:min-h-13 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:pb-0 lg:text-base', here ? 'text-leaf-deep lg:bg-leaf-soft' : 'text-muted hover:text-ink lg:hover:bg-sunk')}>
                  <span className={cx(main && 'press -mt-7 grid size-15 place-items-center rounded-full bg-leaf text-white ring-6 ring-canvas lg:mt-0 lg:size-9 lg:ring-0')}><Icon size={main ? 32 : 26} strokeWidth={main ? 3 : here ? 2.6 : 2.1} className={cx(main && 'lg:size-5')} aria-hidden /></span>{label}</Link></li>;
              })}
            </ul>
          </nav>
          <main id="main" className="mx-auto w-full max-w-xl px-4 pb-36 pt-6 lg:max-w-5xl lg:px-10 lg:pb-16 lg:pt-10">{children}</main>
        </div>
      </ToastProvider></MotionConfig>
    </SWRConfig>
  );
}
