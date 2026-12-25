'use client';
import { Barcode as BarcodeIcon, CameraOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Conflicts from '@/components/conflicts';
import { MEAL_OPTIONS } from '@/components/meal-editor';
import { Button, Card, Field, More, Notice, PageHeader, Segmented, Skeleton, useAction } from '@/components/ui';
import { send, useApi } from '@/lib/client';
import { useAddTarget } from '@/lib/add-target';
import { forGrams } from '@/lib/nutrition';
import { conflicts } from '@/lib/restrictions';
import { nf } from '@/lib/units';

function Camera({ onCode }) {
  const video = useRef(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let controls; let stopped = false;
    (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')]);
        const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]]]);
        controls = await new BrowserMultiFormatReader(hints).decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current, (r) => { if (r && !stopped) { stopped = true; controls?.stop(); onCode(r.getText()); } });
        if (stopped) controls.stop();
      } catch { if (!stopped) setError(true); }
    })();
    return () => { stopped = true; controls?.stop(); };
  }, [onCode]);
  if (error) return <div className="grid min-h-44 place-items-center rounded-2xl bg-sunk p-6 text-center text-muted"><div><CameraOff size={32} className="mx-auto mb-2" aria-hidden /><p className="max-w-[34ch]">The camera isn’t available. Allow access in your browser, or type the number under the barcode.</p></div></div>;
  return <div className="relative overflow-hidden rounded-2xl bg-ink"><video ref={video} muted playsInline className="aspect-[4/3] w-full object-cover" aria-label="Camera view" /><div aria-hidden className="absolute inset-x-[12%] top-1/3 h-1/3 rounded-xl border-3 border-white/90" /></div>;
}
const KEYS = [['calories', 'Calories', 'kcal'], ['protein', 'Protein', 'g'], ['carbohydrates', 'Carbs', 'g'], ['fat', 'Fat', 'g'], ['fiber', 'Fiber', 'g']];
function Product({ p, target: { day, meal: first, done } }) {
  const [run, busy] = useAction();
  const [per, setPer] = useState(p.per100g);
  const [grams, setGrams] = useState(p.servingGrams ?? 100);
  const [meal, setMeal] = useState(first);
  const me = useApi('/api/me').data;
  const ready = ['calories', 'protein', 'carbohydrates', 'fat'].every((k) => per[k] != null);
  const total = forGrams(per, Number(grams) || 0);
  const clash = me ? conflicts([p.name, ...p.allergens], me.preferences) : [];
  const name = `${p.name}${p.brand ? ` (${p.brand.split(',')[0]})` : ''}`.slice(0, 120);
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); run('s', async () => { await send('POST', '/api/diary', { day, mealType: meal, mealName: name, source: 'barcode', date: new Date().toISOString(), items: [{ name, quantityGrams: Number(grams), ...total }] }); done(); }, 'Saved'); }}>
      <Card>
        <div className="flex items-center gap-4">{p.imageUrl && <img src={p.imageUrl} alt="" className="size-20 rounded-xl object-contain" />}<div className="min-w-0"><h2 className="text-xl font-extrabold">{p.name}</h2><p className="text-muted">{p.brand}{p.servingSize && ` · serving ${p.servingSize}`}</p></div></div>
        <More open={p.missing.length > 0} label="What’s in 100 g" className="mt-2"><dl>{KEYS.map(([k, t, u]) => <div key={k} className="flex min-h-11 items-center justify-between gap-3 border-b border-line last:border-0"><dt>{t}</dt><dd className="tnum font-semibold">{p.per100g[k] != null ? `${nf(p.per100g[k], 1)} ${u}` : k === 'fiber' ? <span className="font-normal text-muted">Not listed</span> : <label className="flex items-center gap-2 py-1 font-normal text-muted">From the label<input type="number" min={0} max={k === 'calories' ? 950 : 100} step="any" required className="h-9 w-20 rounded-lg border border-edge px-2 text-ink" onChange={(e) => setPer({ ...per, [k]: e.target.value === '' ? null : Number(e.target.value) })} />{u}</label>}</dd></div>)}</dl></More>
        {p.missing.length > 0 && <Notice tone="warn" className="mt-3">Some numbers are missing. Copy them from the package to continue.</Notice>}
      </Card>
      <Conflicts list={clash} />
      <Card className="grid gap-4"><Field label="How much?" type="number" inputMode="decimal" min={1} max={5000} step="any" required suffix="g" value={grams} onChange={(e) => setGrams(e.target.value)} />
        <div className="flex flex-wrap gap-2">{[...new Set([p.servingGrams, 50, 100, 200].filter(Boolean))].map((g) => <Button key={g} size="sm" variant="soft" onClick={() => setGrams(g)}>{g === p.servingGrams ? `1 serving (${nf(g)} g)` : `${g} g`}</Button>)}</div>
        <Segmented label="Meal" value={meal} onChange={setMeal} options={MEAL_OPTIONS} />
        <div className="flex items-center justify-between"><p className="tnum text-2xl font-black">{ready ? `${nf(total.calories)} calories` : '–'}</p><Button type="submit" disabled={!ready} busy={busy === 's'}>Save</Button></div></Card>
      <p className="text-sm text-muted">Product data from Open Food Facts, a community database. Check the label if something looks off.</p>
    </form>
  );
}
export default function Barcode() {
  const target = useAddTarget();
  const [code, setCode] = useState(null);
  const [typed, setTyped] = useState('');
  const q = useApi(code && `/api/barcode/${code}`);
  return (
    <div className="mx-auto max-w-xl"><PageHeader title="Scan a barcode" back={`/scan${target.query}`} />
      {!code ? <Card className="grid gap-5"><Camera onCode={setCode} /><form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); setCode(typed.replace(/\D/g, '')); }}><Field label="Or type the number" inputMode="numeric" pattern="[0-9 ]{8,18}" title="8 to 14 digits" required value={typed} onChange={(e) => setTyped(e.target.value)} className="flex-1" /><Button type="submit">Look up</Button></form></Card>
        : <div className="grid gap-4">
          {q.isLoading && <div role="status" aria-label="Looking up product"><Skeleton className="h-72" /></div>}
          {q.error && <Card className="text-center"><BarcodeIcon size={40} strokeWidth={1.5} className="mx-auto text-muted" aria-hidden /><h2 className="mt-3 text-lg font-extrabold">{q.error.code === 'no_match' ? 'Product not found' : 'Lookup didn’t work'}</h2><p className="mx-auto mt-1 max-w-[40ch] text-muted">{q.error.message}{q.error.code === 'no_match' && ' You can add it yourself with the values on its label.'}</p><Button href={`/scan/type${target.query}`} className="mt-4">Pick a food instead</Button></Card>}
          {q.data && !q.error && !q.isLoading && target.day && <Product key={code} p={q.data} target={target} />}
          <Button variant="ghost" onClick={() => { setCode(null); setTyped(''); }}>Scan another product</Button>
        </div>}
    </div>
  );
}
