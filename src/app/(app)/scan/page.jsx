'use client';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Picture } from '@/components/pictures';
import { cx, Load, PageHeader, useAction } from '@/components/ui';
import { MealImage } from '@/components/visuals';
import { useAddTarget } from '@/lib/add-target';
import { send, useApi } from '@/lib/client';
import { sum } from '@/lib/nutrition';
import { nf } from '@/lib/units';

const NAME = { breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner', snack: 'a snack' };
const Tile = ({ href, art, title, text, className }) => <Link href={href} className={cx('press flex flex-col items-center justify-center rounded-card p-4 text-center', className)}><Picture name={art} className="size-20" /><span className="mt-2 text-lg font-black leading-tight">{title}</span><span className="text-sm">{text}</span></Link>;
export default function Add() {
  const t = useAddTarget();
  const me = useApi('/api/me').data;
  const recent = useApi('/api/diary/recent');
  const [run, busy] = useAction();
  const again = (e) => run(e._id, async () => { await send('POST', '/api/diary', { mealName: e.mealName, items: e.items, imageUrl: e.imageUrl, estimated: e.estimated, source: 'saved', day: t.day, mealType: t.meal }); t.done(); }, `${e.mealName} added`);
  if (!me) return <Load q={{}} />;
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title={`Add ${t.chosen ? NAME[t.chosen] : 'food'}`} />
      <div className="grid grid-cols-2 gap-3">
        {me.ai && <Tile href={`/scan/food${t.query}`} art="camera" title="Take a photo" text="We suggest what’s on the plate" className="col-span-2 bg-breakfast py-6" />}
        <Tile href={`/scan/type${t.query}`} art="pencil" title="Pick a food" text="Tap a picture or type" className={me.ai ? 'bg-snack' : 'col-span-2 bg-snack py-6'} />
        <Tile href={`/scan/barcode${t.query}`} art="barcode" title="Barcode" text="For packaged food" className={cx('bg-water-soft', !me.ai && 'col-span-2')} />
        {me.ai && <Tile href={`/scan/restaurant${t.query}`} art="menu" title="Restaurant menu" text="Compare dishes before you order" className="col-span-2 bg-lunch text-white" />}
      </div>
      {!me.ai && <p className="mt-4 rounded-card bg-sunk p-5 text-muted"><strong className="font-extrabold text-ink">Photos aren’t switched on yet.</strong> Adding food from a photo of your meal or a menu needs a Gemini key from the owner of this app.</p>}
      {recent.data?.length > 0 && <section className="mt-7"><h2 className="mb-2 text-lg font-black">Have it again</h2>
        <ul className="grid gap-2">{recent.data.slice(0, 5).map((e) => <li key={e._id}><button type="button" disabled={busy != null || !t.day} onClick={() => again(e)} className="press flex w-full items-center gap-3 rounded-card bg-surface p-3 text-left disabled:opacity-60"><MealImage url={e.imageUrl} names={e.items.map((i) => i.name)} className="size-16" /><span className="min-w-0 flex-1"><span className="block truncate font-extrabold">{e.mealName}</span><span className="tnum block text-sm text-muted">{nf(sum(e.items).calories)} calories</span></span><span className="grid size-11 place-items-center rounded-full bg-leaf text-white"><Plus size={22} strokeWidth={3} aria-hidden /></span></button></li>)}</ul></section>}
    </div>
  );
}
