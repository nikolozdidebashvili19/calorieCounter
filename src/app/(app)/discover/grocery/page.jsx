'use client';
import { Archive, CalendarRange, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Picture } from '@/components/pictures';
import { Button, Card, CardHead, cx, Empty, Field, IconButton, Load, PageHeader, useAction, useToast } from '@/components/ui';
import { send, useApi, useToday } from '@/lib/client';
import { CATEGORIES } from '@/lib/grocery';

function Item({ i }) {
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState(i);
  const [run, busy] = useAction();
  const url = `/api/grocery/items/${i._id}`;
  if (edit) return (
    <li className="py-3"><form className="grid grid-cols-2 gap-3" onSubmit={async (e) => { e.preventDefault(); if (await run('s', () => send('PATCH', url, { name: f.name, quantity: f.quantity, category: f.category }))) setEdit(false); }}>
      <Field label="Item" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><Field label="Quantity" value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} /><Field as="select" label="Category" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Field>
      <div className="flex items-end gap-2"><Button type="submit" busy={busy === 's'}>Save</Button><Button variant="ghost" onClick={() => setEdit(false)}>Cancel</Button></div></form></li>
  );
  return (
    <li className="flex items-center border-b border-line last:border-0"><label className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3"><input type="checkbox" checked={i.purchased} onChange={() => run('p', () => send('PATCH', url, { purchased: !i.purchased }))} className="size-7 shrink-0" /><Picture name={i.englishName || i.name} className="size-9 shrink-0" /><span className={cx('min-w-0 flex-1 font-medium first-letter:uppercase', i.purchased && 'text-muted line-through')}>{i.name}</span><span className="tnum text-sm text-muted">{i.quantity}</span></label>
      <IconButton label={`Edit ${i.name}`} icon={Pencil} size={17} onClick={() => { setF(i); setEdit(true); }} /><IconButton label={`Remove ${i.name}`} icon={Trash2} size={17} className="-mr-3" onClick={() => run('d', () => send('DELETE', url))} /></li>
  );
}
export default function Grocery() {
  const today = useToday();
  const q = useApi('/api/grocery');
  const [run, busy] = useAction();
  const toast = useToast();
  const [name, setName] = useState(''); const [quantity, setQuantity] = useState('');
  const act = (key, data, done) => run(key, () => send('POST', '/api/grocery/lists', data), done);
  const fromPlan = async () => { const r = await act('plan', { action: 'from-plan', week: today, from: today }); if (r) toast(r.needed ? 'Added what your plan needs' : 'Nothing to add. Plan some meals first, or you already have it all.'); };
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title="Shopping list" back="/discover" />
      <Load q={q}>{({ list, previous }) => (
        <div className="grid gap-4">
          <Card>
            <form className="mb-3 flex items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await run('add', () => send('POST', '/api/grocery', { items: [{ name, quantity }] }))) { setName(''); setQuantity(''); } }}><Field label="Item" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Tomatoes" className="flex-1" /><Field label="Amount" maxLength={60} value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="500 g" className="w-24" /><Button type="submit" busy={busy === 'add'} aria-label="Add item" className="w-13 shrink-0 px-0"><Plus size={20} aria-hidden /></Button></form>
            {list.items.length ? <>{CATEGORIES.map((c) => { const own = list.items.filter((i) => i.category === c).sort((a, b) => a.purchased - b.purchased); return own.length > 0 && <section key={c} className="mt-5"><h2 className="text-lg font-extrabold">{c}</h2><ul>{own.map((i) => <Item key={i._id} i={i} />)}</ul></section>; })}<Button variant="outline" icon={Archive} className="mt-6 w-full" busy={busy === 'finish'} onClick={() => act('finish', { action: 'finish' }, 'List saved. You can reuse it any time.')}>I’m done shopping</Button></> : <Empty art={<Picture name="basket" className="size-24" />} title="Your list is empty">Type the first thing you need.</Empty>}
          </Card>
          <Button variant="soft" icon={CalendarRange} busy={busy === 'plan'} disabled={!today} onClick={fromPlan}>Add what my meal plan needs</Button>
          {previous.length > 0 && <Card><CardHead title="Old lists" /><ul>{previous.map((l) => <li key={l._id} className="flex items-center gap-3 border-b border-line py-3 last:border-0"><div className="min-w-0 flex-1"><p className="font-semibold">{new Date(l.createdAt).toLocaleDateString([], { day: 'numeric', month: 'long' })}</p><p className="truncate text-sm text-muted">{l.items.map((i) => i.name).join(', ')}</p></div><Button size="sm" variant="soft" icon={RotateCcw} busy={busy === l._id} onClick={() => act(l._id, { action: 'reuse', id: l._id }, 'Added to your list')}>Use again</Button></li>)}</ul></Card>}
        </div>)}</Load></div>
  );
}
