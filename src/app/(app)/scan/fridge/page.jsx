'use client';
import { Camera, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PhotoStep } from '@/components/photo-step';
import { RecipeBody, RecipeRow, SaveRecipe } from '@/components/recipes';
import { Button, Card, CardHead, Chip, Empty, IconButton, Load, More, NotOn, Notice, PageHeader, Sheet, Skeleton, useAction } from '@/components/ui';
import { Picture, Plate } from '@/components/pictures';
import { send, useApi } from '@/lib/client';
import { ingredientKey } from '@/lib/text';

const FILTERS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snacks'], ['high-protein', 'High protein'], ['vegetarian', 'Vegetarian'], ['under-15', 'Under 15 min'], ['under-30', 'Under 30 min'], ['available-only', 'Only what I have']];
const SURE = 0.75;

function Inventory({ initial, ai }) {
  const [list, setList] = useState(initial);
  const [text, setText] = useState('');
  const [run, busy] = useAction();
  const save = (next, scanned) => { setList(next); return run('save', () => send('PUT', '/api/fridge', { ingredients: next.map(({ name, englishName, quantity, confirmed, expirationDate }) => ({ name, englishName, quantity: quantity ?? '', confirmed, expirationDate: expirationDate?.slice(0, 10) || null })), scanned })); };
  const edit = (i, v) => save(list.map((x, j) => (j === i ? { ...x, ...v } : x)));
  const add = (e) => { e.preventDefault(); const name = text.trim(); if (name && !list.some((x) => ingredientKey(x.name) === ingredientKey(name))) save([{ name, quantity: '', confirmed: true }, ...list]); setText(''); };
  const merge = ({ ingredients }) => {
    const known = new Set(list.flatMap((x) => [x.name, x.englishName]).filter(Boolean).map(ingredientKey));
    const found = ingredients.filter((x) => !known.has(ingredientKey(x.name)) && !known.has(ingredientKey(x.englishName))).map((x) => ({ name: x.name, englishName: x.englishName, quantity: x.quantity, confirmed: x.confidence >= SURE }));
    save([...found, ...list], true); setScan(false);
  };
  const [scan, setScan] = useState(false);
  const [detail, setDetail] = useState(false);
  const unsure = list.map((x, i) => ({ ...x, i })).filter((x) => !x.confirmed);
  const sure = list.map((x, i) => ({ ...x, i })).filter((x) => x.confirmed);
  const row = (x) => (
    <li key={`${x.name}${x.i}`} className="border-b border-line py-1.5 last:border-0">
      <div className="flex items-center gap-2"><Picture name={x.englishName || x.name} className="size-10 shrink-0" />
        <input aria-label="Ingredient" defaultValue={x.name} maxLength={80} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== x.name) edit(x.i, { name: v, englishName: undefined }); }} className="min-h-10 min-w-0 flex-1 rounded-lg bg-transparent px-2 font-semibold hover:bg-sunk" />
        {!x.confirmed && <Button size="sm" onClick={() => edit(x.i, { confirmed: true })} aria-label={`Yes, I have ${x.name}`}>Yes</Button>}
        <IconButton label={`Remove ${x.name}`} icon={Trash2} size={18} onClick={() => save(list.filter((_, j) => j !== x.i))} />
      </div>
      {x.confirmed && detail && <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-2 pl-14 text-sm text-muted"><label className="flex items-center gap-1.5">Amount<input defaultValue={x.quantity} maxLength={60} placeholder="optional" onBlur={(e) => e.target.value !== (x.quantity ?? '') && edit(x.i, { quantity: e.target.value.trim() })} className="h-11 w-24 rounded-lg bg-sunk px-2 text-ink" /></label><label className="flex items-center gap-1.5">Use by<input type="date" defaultValue={x.expirationDate?.slice(0, 10) ?? ''} onBlur={(e) => e.target.value !== (x.expirationDate?.slice(0, 10) ?? '') && edit(x.i, { expirationDate: e.target.value || null })} className="h-11 rounded-lg bg-sunk px-2 text-ink" /></label></div>}
    </li>
  );
  return (
    <div className="grid gap-4">
      {ai && (scan ? <><PhotoStep endpoint="/api/ai/fridge" working="Finding your ingredients…" hint="Open the door fully and get every shelf in frame. The photo is analysed, then discarded." art={<Picture name="fridge" className="mx-auto size-28" />} onResult={merge} />{list.length > 0 && <Button variant="ghost" onClick={() => setScan(false)}>Cancel</Button>}</> : <Button variant={list.length ? 'soft' : 'primary'} icon={Camera} onClick={() => setScan(true)}>Take a photo of my fridge</Button>)}
      <Card>
        <CardHead title="What I have" action={busy ? <span className="text-sm text-muted">Saving…</span> : sure.length > 0 && <button type="button" aria-pressed={detail} onClick={() => setDetail(!detail)} className="min-h-11 text-sm font-bold text-leaf-deep hover:underline">{detail ? 'Done' : 'Amounts and dates'}</button>} />
        <form onSubmit={add} className="mb-3 flex gap-2"><input aria-label="Add an ingredient" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Eggs, milk, rice…" maxLength={80} /><Button type="submit" variant="soft" icon={Plus}>Add</Button></form>
        {unsure.length > 0 && <div className="mb-4 rounded-2xl bg-notice px-3 py-2"><h3 className="px-2 pt-1 font-bold text-notice-ink">Do you have these?</h3><ul>{unsure.map(row)}</ul></div>}
        {sure.length > 0 ? <ul>{sure.map(row)}</ul> : !unsure.length && <p className="text-muted">Nothing here yet. Type the first thing you have.</p>}
        <p className="mt-3 text-sm text-muted">A photo can’t show whether food is still good. Check dates and storage yourself.</p>
      </Card>
    </div>
  );
}
function Ideas({ hasFood }) {
  const [filters, setFilters] = useState([]);
  const [res, setRes] = useState(null);
  const [open, setOpen] = useState(null);
  const [run, busy] = useAction();
  const flip = (f) => setFilters((x) => (x.includes(f) ? x.filter((y) => y !== f) : [...x.filter((y) => !(f.startsWith('under') && y.startsWith('under'))), f]));
  const go = () => run('go', async () => setRes(await send('POST', '/api/ai/recipes', { filters }, { silent: true })));
  return (
    <Card id="ideas" className="scroll-mt-6">
      <CardHead title="What can I cook?" />
      <More label={filters.length ? `Choices (${filters.length})` : 'Choices'} className="mb-2"><div className="mb-3 flex flex-wrap gap-2">{FILTERS.map(([v, t]) => <Chip key={v} on={filters.includes(v)} onClick={() => flip(v)}>{t}</Chip>)}</div></More>
      <Button className="w-full" icon={Sparkles} busy={busy === 'go'} disabled={!hasFood} onClick={go}>{res ? 'Show me other ideas' : 'Show me ideas'}</Button>
      {!hasFood && <p className="mt-2 text-sm text-muted">Add at least one thing you have first.</p>}
      {busy === 'go' ? <div role="status" aria-label="Finding meals" className="mt-5 grid gap-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div> : res && <div className="mt-3">
        {res.removed > 0 && <Notice className="mb-2">We left out {res.removed} {res.removed === 1 ? 'idea' : 'ideas'} that didn’t fit your allergies or diet.</Notice>}
        {res.recipes.length ? res.recipes.map((r, i) => <RecipeRow key={i} r={r} onOpen={() => setOpen(r)} />) : <Empty art={<Plate className="w-24" />} title="No match this time">Try fewer filters, or add another ingredient or two.</Empty>}
      </div>}
      <Sheet open={Boolean(open)} onClose={() => setOpen(null)} title={open?.name ?? ''}>{open && <RecipeBody r={open} missing={open.missing} source={`idea:${open.name.slice(0, 80)}`}><SaveRecipe r={open} /></RecipeBody>}</Sheet>
    </Card>
  );
}
export default function Fridge() {
  const q = useApi('/api/fridge');
  const me = useApi('/api/me').data;
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title="My fridge" back="/discover" />
      <Load q={me ? q : {}}>{(f) => <div className="grid gap-4"><Inventory initial={f.ingredients} ai={me.ai} />{me.ai ? <Ideas hasFood={f.ingredients.some((i) => i.confirmed)} /> : <NotOn what="Meal ideas">Your list still helps: recipes and plans show what’s missing from it.</NotOn>}</div>}</Load></div>
  );
}
