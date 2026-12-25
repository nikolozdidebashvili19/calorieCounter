'use client';
import { motion, useReducedMotion } from 'framer-motion';
import { nf } from '@/lib/units';
import { Plate } from './pictures';
import { cx } from './ui';

export { Plate };

const ease = [0.22, 1, 0.36, 1];

const MACROS = [['protein', 'Protein', 'bg-protein'], ['carbohydrates', 'Carbs', 'bg-carbs'], ['fat', 'Fat', 'bg-fat'], ['fiber', 'Fiber', 'bg-fiber']];
export function MacroBars({ totals, targets, className }) {
  return (
    <dl className={cx('grid grid-cols-2 gap-x-6 gap-y-3.5', className)}>
      {MACROS.map(([k, name, color]) => (
        <div key={k}>
          <div className="flex items-baseline justify-between gap-2 text-sm"><dt className="font-semibold">{name}</dt><dd className="tnum text-muted"><span className="font-semibold text-ink">{nf(totals[k])}</span> / {nf(targets[k])} g</dd></div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunk"><div className={cx('h-full rounded-full transition-[width] duration-500', color)} style={{ width: `${Math.min(100, (totals[k] / (targets[k] || 1)) * 100)}%` }} /></div>
        </div>
      ))}
    </dl>
  );
}
export function MacroLine({ n, className }) {
  return <p className={cx('tnum text-sm text-muted', className)}>{nf(n.protein)} g protein · {nf(n.carbohydrates)} g carbs · {nf(n.fat)} g fat</p>;
}

const BOTTLE = 'M34 4h32a5 5 0 0 1 5 5v13c0 7 15 13 15 31v117a16 16 0 0 1-16 16H30a16 16 0 0 1-16-16V53c0-18 15-24 15-31V9a5 5 0 0 1 5-5Z';
export function Bottle({ percent, className }) {
  const reduce = useReducedMotion();
  const top = 186 - (Math.min(100, percent) / 100) * 150;
  return (
    <svg viewBox="0 0 100 190" className={className} role="img" aria-label={`Water bottle, ${nf(percent, 1)} percent of your goal`}>
      <defs><clipPath id="bottle"><path d={BOTTLE} /></clipPath></defs>
      <path d={BOTTLE} fill="var(--color-water-soft)" />
      <g clipPath="url(#bottle)">
        <motion.g initial={false} animate={{ y: top }} transition={{ duration: reduce ? 0 : 0.7, ease }}>
          <path d="M-10 4c18-7 34 6 54 1s38-7 66 0v200H-10Z" fill="var(--color-water)" />
        </motion.g>
        {[74, 111, 148].map((y) => <path key={y} d={`M72 ${y}h14`} stroke="#fff" strokeOpacity=".8" strokeWidth="2.5" />)}
      </g>
      <path d="M29 22h42" stroke="var(--color-water)" strokeWidth="3" />
      <path d={BOTTLE} fill="none" stroke="var(--color-water)" strokeWidth="3" />
    </svg>
  );
}

export function MealImage({ url, names, className }) {
  return url ? <img src={url} alt="" className={cx('shrink-0 rounded-full object-cover', className)} /> : <Plate names={names} className={cx('shrink-0', className)} />;
}
