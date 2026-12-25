'use client';
import { ArrowLeft, Check, ChevronDown, CircleAlert, Info, LoaderCircle, X } from 'lucide-react';
import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';

export const cx = (...c) => c.filter(Boolean).join(' ');
const VARIANT = {
  primary: 'bg-leaf text-white hover:bg-leaf-deep active:bg-leaf-deep',
  soft: 'bg-leaf-soft text-leaf-deep hover:bg-[#d3e5cf]',
  outline: 'border-[1.5px] border-edge bg-surface text-ink hover:bg-sunk',
  ghost: 'text-leaf-deep hover:bg-leaf-soft',
  'danger-ghost': 'text-danger hover:bg-danger-soft',
  danger: 'bg-danger text-white hover:bg-[#87301f]',
};
export function Button({ variant = 'primary', busy, className, children, href, icon: Icon, size = 'md', ...props }) {
  const cls = cx('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-extrabold press disabled:opacity-55', size === 'sm' ? 'min-h-11 px-4 text-sm' : 'min-h-13 px-6', VARIANT[variant], className);
  const inner = <>{busy ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : Icon && <Icon size={18} aria-hidden />}{children}</>;
  return href ? <Link href={href} className={cls} {...props}>{inner}</Link> : <button type="button" {...props} disabled={busy || props.disabled} aria-busy={busy || undefined} className={cls}>{inner}</button>;
}
export function IconButton({ label, icon: Icon, className, size = 20, ...props }) {
  return <button type="button" aria-label={label} title={label} {...props} className={cx('grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-sunk hover:text-ink disabled:opacity-40', className)}><Icon size={size} aria-hidden /></button>;
}
export const Card = ({ as: As = 'section', className, ...p }) => <As {...p} className={cx('rounded-card bg-surface p-5', className)} />;
export function CardHead({ title, action }) {
  return <div className="mb-3 flex min-h-8 items-center justify-between gap-3"><h2 className="text-lg font-extrabold">{title}</h2>{action}</div>;
}
export function PageHeader({ title, back, children, note }) {
  return (
    <header className="mb-6 mt-1">
      {back && <Link href={back} className="-ml-1 mb-2 inline-flex min-h-11 items-center gap-1 font-bold text-leaf-deep hover:underline"><ArrowLeft size={18} aria-hidden />Back</Link>}
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-black tracking-tight">{title}</h1>{children}</div>
      {note && <p className="mt-1.5 max-w-[65ch] text-muted">{note}</p>}
    </header>
  );
}
export function Field({ label, hint, error, suffix, children, className, as: As = 'input', ...props }) {
  const id = useId();
  const described = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <div className="relative">
        <As id={id} aria-describedby={described} aria-invalid={error ? 'true' : undefined} {...props} className={cx('field', suffix && (suffix.length > 4 ? 'pr-24' : 'pr-14'))}>{children}</As>
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">{suffix}</span>}
      </div>
      {hint && <p id={`${id}-h`} className="mt-1 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-e`} className="mt-1 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
export function Chip({ on, children, className, ...props }) {
  return <button type="button" aria-pressed={on} {...props} className={cx('inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] px-4 text-sm font-semibold transition-colors', on ? 'border-leaf bg-leaf text-white' : 'border-edge bg-surface hover:bg-sunk', className)}>{on && <Check size={16} aria-hidden />}{children}</button>;
}
export function Segmented({ label, value, onChange, options }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-sunk p-1">
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={cx('min-h-11 flex-1 whitespace-nowrap rounded-full px-1.5 text-sm font-semibold transition-colors', v === value ? 'bg-ink text-white' : 'text-muted hover:text-ink')}>{text}</button>)}
    </div>
  );
}
export function Switch({ checked, onChange, label, hint, disabled }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div><p id={id} className="font-semibold">{label}</p>{hint && <p className="text-sm text-muted">{hint}</p>}</div>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={id} disabled={disabled} onClick={() => onChange(!checked)} className={cx('relative h-8 w-13 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-leaf' : 'bg-edge')}><span className={cx('absolute left-1 top-1 size-6 rounded-full bg-white transition-transform duration-200', checked && 'translate-x-5')} /></button>
    </div>
  );
}
export function Notice({ tone = 'info', children, className }) {
  const T = { info: ['bg-leaf-soft text-leaf-deep', Info], warn: ['bg-notice text-notice-ink', CircleAlert], error: ['bg-danger-soft text-danger', CircleAlert] }[tone];
  const Icon = T[1];
  return <div role={tone === 'error' ? 'alert' : undefined} className={cx('flex gap-2.5 rounded-xl px-3.5 py-3 text-sm', T[0], className)}><Icon size={18} className="mt-0.5 shrink-0" aria-hidden /><div className="min-w-0">{children}</div></div>;
}
export const Skeleton = ({ className }) => <div aria-hidden className={cx('skeleton', className)} />;
export const PageSkeleton = () => <div role="status" aria-label="Loading" className="grid gap-4"><Skeleton className="h-52" /><Skeleton className="h-28" /><Skeleton className="h-40" /></div>;
export function Empty({ art, title, children, action }) {
  return <div className="flex flex-col items-center px-4 py-8 text-center">{art}<h3 className="mt-4 text-lg font-extrabold">{title}</h3><p className="mt-1 max-w-[42ch] text-muted">{children}</p>{action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}</div>;
}
/** Loading, error and content for one request. */
export function Load({ q, children, skeleton }) {
  if (q.data) return children(q.data);
  if (q.error) return <Notice tone="error"><p>{q.error.message}</p><button className="mt-1 font-semibold underline" onClick={() => q.mutate()}>Try again</button></Notice>;
  return skeleton ?? <PageSkeleton />;
}
export function Sheet({ open, onClose, title, children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => { const d = ref.current; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={() => open && onClose()} onMouseDown={(e) => e.target === ref.current && onClose()}
      className="sheet fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[90dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-3xl bg-canvas p-0 shadow-lift sm:bottom-auto sm:top-[6dvh] sm:max-h-[88dvh] sm:rounded-3xl">
      {open && <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"><div className="mb-4 flex items-center justify-between gap-3"><h2 id={id} className="text-2xl font-black tracking-tight">{title}</h2><IconButton label="Close" icon={X} onClick={onClose} /></div>{children}</div>}
    </dialog>
  );
}
export const EstimateTag = ({ children = 'Estimate' }) => <span className="inline-flex shrink-0 items-center rounded-full bg-notice px-2 py-0.5 text-xs font-semibold text-notice-ink">{children}</span>;

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);
export function ToastProvider({ children }) {
  const [t, setT] = useState(null);
  const timer = useRef(null);
  const show = useCallback((message, opts = {}) => { clearTimeout(timer.current); setT({ message, ...opts }); timer.current = setTimeout(() => setT(null), opts.action ? 7000 : 4000); }, []);
  return (
    <ToastContext.Provider value={show}>{children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 lg:bottom-6">
        {t && <div className={cx('pointer-events-auto flex max-w-md items-center gap-3 rounded-full px-5 py-3 text-sm font-medium text-white shadow-lift', t.error ? 'bg-danger' : 'bg-ink')}>{t.message}{t.action && <button className="font-bold underline" onClick={() => { setT(null); t.onAction(); }}>{t.action}</button>}</div>}
      </div>
    </ToastContext.Provider>
  );
}
/** Runs an async action with a busy flag and turns failures into a message. */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(null);
  const run = useCallback(async (key, fn, done) => {
    setBusy(key);
    try { const r = await fn(); if (done) toast(done); return r; } catch (e) { toast(e.message, { error: true }); return undefined; } finally { setBusy(null); }
  }, [toast]);
  return [run, busy];
}

/** Detail that waits until it is asked for. */
export function More({ label, children, className, open }) {
  return <details open={open} className={cx('group', className)}><summary className="inline-flex min-h-11 items-center gap-1.5 font-bold text-leaf-deep hover:underline">{label}<ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden /></summary><div className="pt-2">{children}</div></details>;
}
/** Shown in place of an AI feature while the server has no Gemini key, so nobody starts something that can't finish. */
export function NotOn({ what, children }) {
  return <div className="rounded-card bg-sunk p-5"><h2 className="text-lg font-extrabold">{what} isn’t switched on yet</h2><p className="mt-1 text-muted">{children} To switch it on, the owner of this app adds a Gemini key.</p></div>;
}
