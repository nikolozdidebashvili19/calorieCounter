'use client';
import { useEffect, useMemo, useState } from 'react';
import Conflicts from '@/components/conflicts';
import MealEditor from '@/components/meal-editor';
import { PhotoStep } from '@/components/photo-step';
import { Picture } from '@/components/pictures';
import { Button, Load, NotOn, PageHeader } from '@/components/ui';
import { useAddTarget } from '@/lib/add-target';
import { useApi } from '@/lib/client';

export default function ScanFood() {
  const t = useAddTarget();
  const me = useApi('/api/me').data;
  const [r, setR] = useState(null);
  const url = useMemo(() => r?.photo && URL.createObjectURL(r.photo), [r]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);
  if (!me || !t.day) return <Load q={{}} />;
  const type = `/scan/type${t.query}`;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={r ? 'Is this right?' : 'Take a photo'} back={`/scan${t.query}`} note={r && 'We guessed from your photo. Change anything that’s wrong, then save.'} />
      {!me.ai ? <div className="grid gap-4"><NotOn what="Photo scanning">You can still add this meal by picking the foods.</NotOn><Button href={type}>Pick a food</Button></div>
        : !r ? <PhotoStep note endpoint="/api/ai/food" working="Looking at your meal…" hint="Hold your phone above the plate, in good light." art={<Picture name="camera" className="mx-auto size-28" />} onResult={(a, photo) => setR({ ...a, photo })} manual={<Button variant="outline" href={type}>Pick the food instead</Button>} />
          : <div className="grid gap-5">
            {url && <img src={url} alt="Your meal" className="max-h-60 w-full rounded-card object-cover" />}
            <Conflicts list={r.conflicts} />
            <MealEditor day={t.day} photo={r.photo} initial={{ mealType: t.meal, mealName: r.mealName, items: r.items, source: 'scan', estimated: true }} onSaved={t.done} />
            <Button variant="ghost" onClick={() => setR(null)}>Use another photo</Button>
          </div>}
    </div>
  );
}
