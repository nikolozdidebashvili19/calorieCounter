'use client';
import { useState } from 'react';
import { MEAL_OPTIONS } from '@/components/meal-editor';
import { PhotoStep } from '@/components/photo-step';
import { Picture } from '@/components/pictures';
import { Button, Card, cx, EstimateTag, Load, More, NotOn, Notice, PageHeader, Segmented, useAction } from '@/components/ui';
import { useAddTarget } from '@/lib/add-target';
import { photoForm, send, useApi } from '@/lib/client';
import { NUTRIENTS, sum } from '@/lib/nutrition';
import { nf } from '@/lib/units';

const COLS = [['calories', 'Calories', 'kcal'], ['protein', 'Protein', 'g'], ['carbohydrates', 'Carbs', 'g'], ['fat', 'Fat', 'g'], ['fiber', 'Fiber', 'g']];
export default function Restaurant() {
  const t = useAddTarget(); const day = t.day;
  const me = useApi('/api/me').data;
  const [r, setR] = useState(null);
  const [picked, setPicked] = useState([]);
  const [meal, setMeal] = useState(t.meal);
  const [run, busy] = useAction();
  const chosen = picked.map((i) => r.items[i]);
  const save = () => run('s', async () => {
    const imageUrl = r.kind === 'meal' ? await send('POST', '/api/images', photoForm(r.photo), { silent: true }).then((x) => x.url, () => null) : null;
    await send('POST', '/api/diary', { day, mealType: meal, mealName: chosen.map((c) => c.name).join(', ').slice(0, 120), source: 'restaurant', estimated: true, imageUrl, date: new Date().toISOString(), items: chosen.map((c) => ({ name: c.name, quantityGrams: c.portionGrams, ...Object.fromEntries(NUTRIENTS.map((k) => [k, c[k]])) })) });
    t.done();
  }, 'Saved');
  if (!me) return <Load q={{}} />;
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title={r ? (r.kind === 'menu' ? 'On the menu' : 'On your table') : 'Restaurant menu'} back={`/scan${t.query}`} />
      {!me.ai ? <NotOn what="Menu scanning">You can still pick the foods you ordered.</NotOn> : !r ? <PhotoStep endpoint="/api/ai/restaurant" working="Reading your photo…" hint="Photograph one menu page, or the meal in front of you." art={<Picture name="menu" className="mx-auto size-28" />} onResult={(a, photo) => { setR({ ...a, photo }); setPicked(a.kind === 'meal' ? a.items.map((_, i) => i) : []); }} />
        : <div className="grid gap-4">
          <Notice tone="warn">All values are estimates for a typical portion. The restaurant hasn’t verified them, and allergens can’t be confirmed from a photo. Ask the staff.</Notice>
          <Card className="py-2"><ul>{r.items.map((x, i) => { const on = picked.includes(i); return <li key={i} className="border-b border-line last:border-0"><label className={cx('-mx-2 flex cursor-pointer gap-3 rounded-2xl px-2 py-3', on && 'bg-leaf-soft')}><input type="checkbox" checked={on} onChange={() => setPicked(on ? picked.filter((y) => y !== i) : [...picked, i])} className="mt-1 size-6 shrink-0" /><span className="min-w-0 flex-1"><span className="block font-bold">{x.name}</span>{x.description && <span className="block text-sm text-muted">{x.description}</span>}{x.conflicts.length > 0 && <span className="block text-sm font-semibold text-notice-ink">May contain: {x.conflicts.join(', ')}</span>}</span><span className="tnum text-right text-sm"><span className="block font-bold">~{nf(x.calories)}</span><span className="text-muted">calories</span></span></label></li>; })}</ul></Card>
          {chosen.length > 0 && <Card className="grid gap-4">
            <div className="flex items-center gap-2"><h2 className="text-lg font-extrabold">{nf(sum(chosen).calories)} calories</h2><EstimateTag /></div>
            <More label="Compare the numbers"><div className="overflow-x-auto"><table className="tnum w-full text-sm"><thead><tr><th className="py-2 text-left font-semibold text-muted">Per portion</th>{chosen.map((c, i) => <th key={i} className="min-w-24 px-2 py-2 text-right align-bottom font-bold">{c.name}</th>)}{chosen.length > 1 && <th className="px-2 py-2 text-right align-bottom font-semibold text-muted">Total</th>}</tr></thead><tbody>{COLS.map(([k, t, u]) => <tr key={k} className="border-t border-line"><th scope="row" className="py-2 text-left font-medium">{t}</th>{chosen.map((c, i) => <td key={i} className="px-2 text-right">{nf(c[k])} {u}</td>)}{chosen.length > 1 && <td className="px-2 text-right text-muted">{nf(sum(chosen)[k])} {u}</td>}</tr>)}</tbody></table></div></More>
            <Segmented label="Meal" value={meal} onChange={setMeal} options={MEAL_OPTIONS} />
            <Button busy={busy === 's'} disabled={!day} onClick={save}>{chosen.length > 1 ? `Save these ${chosen.length}` : 'Save this'}</Button></Card>}
          <Button variant="ghost" onClick={() => { setR(null); setPicked([]); }}>Scan another photo</Button>
        </div>}
    </div>
  );
}
