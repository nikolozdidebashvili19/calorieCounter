'use client';
import MealEditor from '@/components/meal-editor';
import { Load, PageHeader } from '@/components/ui';
import { useAddTarget } from '@/lib/add-target';

export default function TypeFood() {
  const t = useAddTarget();
  if (!t.day) return <Load q={{}} />;
  return <div className="mx-auto max-w-2xl"><PageHeader title="What did you have?" back={`/scan${t.query}`} /><MealEditor day={t.day} initial={{ mealType: t.meal }} onSaved={t.done} /></div>;
}
