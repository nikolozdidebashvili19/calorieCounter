'use client';
import { CopyPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { addHref } from '@/lib/add-target';
import { send } from '@/lib/client';
import { addDays } from '@/lib/dates';
import { MEAL_LABEL, MEALS, sum } from '@/lib/nutrition';
import { portionOf, sayPortion } from '@/lib/portions';
import { nf } from '@/lib/units';
import MealEditor from './meal-editor';
import { Picture } from './pictures';
import { Button, EstimateTag, Field, More, Sheet, useAction, useToast } from './ui';
import { MacroLine, MealImage } from './visuals';

const amount = (i) => { const p = portionOf(i.name); const n = Math.round(i.quantityGrams / p.grams * 2) / 2; return n >= 0.5 ? sayPortion(n, p) : `${nf(i.quantityGrams)} g`; };
function MealDetail({ entry, onClose, extra }) {
  const [mode, setMode] = useState('view');
  const [to, setTo] = useState(addDays(entry.day, 1));
  const [run, busy] = useAction();
  const toast = useToast();
  const remove = () => run('del', async () => { await send('DELETE', `/api/diary/${entry._id}`); onClose(); toast('Meal deleted'); });
  if (mode === 'edit') return <MealEditor day={entry.day} entryId={entry._id} initial={entry} onSaved={onClose} />;
  return (
    <div className="grid gap-4">
      {entry.imageUrl && <img src={entry.imageUrl} alt={`Your photo of ${entry.mealName}`} className="max-h-60 w-full rounded-card object-cover" />}
      <ul className="rounded-card bg-surface px-4 py-1">{entry.items.map((i, n) => <li key={n} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0"><Picture name={i.name} className="size-11 shrink-0" /><span className="min-w-0 flex-1"><span className="block font-extrabold leading-tight">{i.name}</span><span className="block text-sm text-muted">{amount(i)}</span></span><span className="tnum text-sm text-muted">{nf(i.calories)}</span></li>)}</ul>
      <p className="flex items-center gap-2 text-lg font-extrabold"><span className="tnum">{nf(sum(entry.items).calories)} calories</span>{entry.estimated && <EstimateTag />}</p>
      {mode === 'copy' ? <form className="flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); run('copy', async () => { await send('POST', `/api/diary/${entry._id}`, { day: to }); onClose(); }, 'Meal copied'); }}><Field label="Copy to" type="date" required value={to} onChange={(e) => setTo(e.target.value)} className="flex-1" /><Button type="submit" busy={busy === 'copy'}>Copy</Button></form>
        : mode === 'delete' ? <div className="flex flex-wrap items-center gap-3"><p className="w-full font-extrabold">Delete this meal for good?</p><Button variant="outline" onClick={() => setMode('view')}>Keep it</Button><Button variant="danger" busy={busy === 'del'} onClick={remove}>Delete</Button></div>
          : <><div className="grid grid-cols-2 gap-2"><Button variant="soft" icon={Pencil} onClick={() => setMode('edit')}>Change</Button>{extra ?? <Button variant="outline" icon={CopyPlus} onClick={() => setMode('copy')}>Copy</Button>}</div>
            <More label="More about this meal"><MacroLine n={sum(entry.items)} className="mb-3" /><div className="flex flex-wrap gap-2">{extra && <Button variant="outline" icon={CopyPlus} onClick={() => setMode('copy')}>Copy to another day</Button>}<Button variant="danger-ghost" icon={Trash2} onClick={() => setMode('delete')}>Delete</Button></div></More></>}
    </div>
  );
}
const EntryRow = ({ e, onOpen }) => <button type="button" onClick={onOpen} className="press flex w-full items-center gap-3 rounded-2xl py-2 text-left"><MealImage url={e.imageUrl} names={e.items.map((i) => i.name)} className="size-16" /><span className="min-w-0 flex-1"><span className="block truncate font-extrabold">{e.mealName}</span><span className="tnum flex items-center gap-2 text-sm text-muted">{nf(sum(e.items).calories)} calories{e.estimated && <EstimateTag />}</span></span></button>;

/** What is on one plate. With a single dish it opens straight on it. */
export function MealSheet({ meal, entries, day, today, onClose }) {
  const [picked, setPicked] = useState(null);
  const shut = () => { setPicked(null); onClose(); };
  const entry = entries.length === 1 ? entries[0] : entries.find((e) => e._id === picked);
  const add = meal && <Button href={addHref(meal, day, today)} icon={Plus}>Add more</Button>;
  return (
    <Sheet open={Boolean(meal && entries.length)} onClose={shut} title={entry?.mealName ?? MEAL_LABEL[meal] ?? ''}>
      {entry ? <MealDetail key={entry._id} entry={entry} onClose={shut} extra={add} /> : <div className="grid gap-4"><div className="rounded-card bg-surface px-4 py-2">{entries.map((e) => <EntryRow key={e._id} e={e} onOpen={() => setPicked(e._id)} />)}</div>{add}</div>}
    </Sheet>
  );
}
export function MealList({ entries, day, today }) {
  const [openId, setOpenId] = useState(null);
  const open = entries.find((e) => e._id === openId);
  return (
    <>
      <div className="grid gap-2">{MEALS.map((m) => { const own = entries.filter((e) => e.mealType === m); return (
        <section key={m} className="rounded-card bg-surface px-4 py-3"><div className="flex items-center justify-between"><h3 className="text-lg font-extrabold">{MEAL_LABEL[m]}</h3><Link href={addHref(m, day, today)} aria-label={`Add to ${MEAL_LABEL[m].toLowerCase()}`} className="press -mr-1 grid size-11 place-items-center rounded-full bg-leaf-soft text-leaf-deep"><Plus size={22} strokeWidth={3} aria-hidden /></Link></div>
          {own.map((e) => <EntryRow key={e._id} e={e} onOpen={() => setOpenId(e._id)} />)}</section>); })}</div>
      <Sheet open={Boolean(open)} onClose={() => setOpenId(null)} title={open?.mealName ?? ''}>{open && <MealDetail key={open._id} entry={open} onClose={() => setOpenId(null)} />}</Sheet>
    </>
  );
}
