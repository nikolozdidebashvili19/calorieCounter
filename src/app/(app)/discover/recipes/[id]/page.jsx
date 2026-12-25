'use client';
import { CalendarPlus, Heart, Pencil, Trash2, Utensils } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import Conflicts from '@/components/conflicts';
import { MEAL_OPTIONS } from '@/components/meal-editor';
import RecipeForm from '@/components/recipe-form';
import { RecipeBody } from '@/components/recipes';
import { Button, Card, Field, IconButton, Load, PageHeader, Segmented, Sheet, useAction } from '@/components/ui';
import { mealNow, send, useApi, useToday } from '@/lib/client';
import { round1, scale } from '@/lib/nutrition';

function Use({ r, kind, today, onClose }) {
  const [meal, setMeal] = useState(r.mealType ?? mealNow());
  const [day, setDay] = useState(today);
  const [servings, setServings] = useState(1);
  const [run, busy] = useAction();
  const eat = kind === 'eat';
  const grams = r.ingredients.reduce((s, i) => s + i.grams, 0) / r.servings;
  const go = (e) => {
    e.preventDefault();
    run('go', async () => {
      if (eat) await send('POST', '/api/diary', { day, mealType: meal, mealName: r.name, source: 'recipe', estimated: true, date: new Date().toISOString(), items: [{ name: r.name, quantityGrams: round1(grams * servings), ...scale(r.nutritionPerServing, Number(servings)) }] });
      else await send('POST', '/api/plan', { day, mealType: meal, recipeId: r._id });
      onClose();
    }, eat ? 'Saved to your day' : 'Added to your plan');
  };
  return <form onSubmit={go} className="grid gap-4"><Segmented label="Meal" value={meal} onChange={setMeal} options={MEAL_OPTIONS} /><Field label="Day" type="date" required value={day} onChange={(e) => setDay(e.target.value)} />{eat && <Field label="How many servings?" type="number" min={0.25} max={10} step={0.25} required value={servings} onChange={(e) => setServings(e.target.value)} />}<Button type="submit" busy={busy === 'go'}>{eat ? 'Save' : 'Add to plan'}</Button></form>;
}
export default function RecipePage() {
  const { id } = useParams();
  const router = useRouter();
  const today = useToday();
  const [edit, setEdit] = useState(false);
  const [use, setUse] = useState(null);
  const [sure, setSure] = useState(false);
  const [gone, setGone] = useState(false);
  const q = useApi(gone ? null : `/api/recipes/${id}`);
  const [run, busy] = useAction();
  return (
    <Load q={q}>{(r) => edit ? <><PageHeader title="Edit recipe" /><RecipeForm recipe={r} /><Button variant="ghost" className="mt-4" onClick={() => setEdit(false)}>Cancel</Button></> : (
      <div className="mx-auto max-w-2xl"><PageHeader title={r.name} back="/discover/recipes"><IconButton label={r.isFavorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={r.isFavorite} icon={Heart} className={r.isFavorite ? 'text-leaf [&_svg]:fill-leaf' : ''} onClick={() => run('fav', () => send('PATCH', `/api/recipes/${id}`, { isFavorite: !r.isFavorite }))} /></PageHeader>
        <Card><RecipeBody r={r} missing={r.missing} source={`recipe:${id}`}>
          <Conflicts list={r.conflicts} />
          <div className="flex flex-wrap gap-2"><Button icon={Utensils} onClick={() => setUse('eat')}>I ate this</Button><Button variant="soft" icon={CalendarPlus} onClick={() => setUse('plan')}>Plan it</Button><Button variant="outline" icon={Pencil} onClick={() => setEdit(true)}>Edit</Button></div>
        </RecipeBody></Card>
        <div className="mt-4 flex justify-end gap-2">{sure ? <><Button variant="outline" onClick={() => setSure(false)}>Keep it</Button><Button variant="danger" busy={busy === 'del'} onClick={() => run('del', async () => { setGone(true); await send('DELETE', `/api/recipes/${id}`); router.push('/discover/recipes'); }, 'Recipe deleted')}>Delete recipe</Button></> : <Button variant="danger-ghost" icon={Trash2} onClick={() => setSure(true)}>Delete</Button>}</div>
        <Sheet open={Boolean(use)} onClose={() => setUse(null)} title={use === 'eat' ? 'I ate this' : 'Add to your plan'}>{use && today && <Use r={r} kind={use} today={today} onClose={() => setUse(null)} />}</Sheet>
      </div>)}</Load>
  );
}
