'use client';
import { Heart, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { RecipeRow } from '@/components/recipes';
import { Button, Card, Empty, IconButton, Load, PageHeader, Segmented, useAction } from '@/components/ui';
import { Plate } from '@/components/visuals';
import { send, useApi } from '@/lib/client';

export default function Recipes() {
  const q = useApi('/api/recipes');
  const router = useRouter();
  const [show, setShow] = useState('all');
  const [run] = useAction();
  return (
    <div className="mx-auto max-w-2xl"><PageHeader title="My recipes" back="/discover"><Button href="/discover/recipes/new" icon={Plus} size="sm">Add</Button></PageHeader>
      <Load q={q}>{(all) => { const list = show === 'fav' ? all.filter((r) => r.isFavorite) : all; return <div className="grid gap-4">{all.length > 0 && <Segmented label="Show" value={show} onChange={setShow} options={[['all', 'All'], ['fav', 'Favorites']]} />}<Card className="py-2">{list.length ? list.map((r) => <RecipeRow key={r._id} r={r} onOpen={() => router.push(`/discover/recipes/${r._id}`)}><IconButton label={r.isFavorite ? `Remove ${r.name} from favorites` : `Add ${r.name} to favorites`} aria-pressed={r.isFavorite} icon={Heart} className={r.isFavorite ? 'text-leaf [&_svg]:fill-leaf' : ''} onClick={() => run(r._id, () => send('PATCH', `/api/recipes/${r._id}`, { isFavorite: !r.isFavorite }))} /></RecipeRow>) : <Empty art={<Plate names={show === 'fav' ? ['strawberry', 'yogurt', 'granola'] : []} className="w-28" />} title={show === 'fav' ? 'No favorites yet' : 'No recipes yet'} action={show === 'all' && <Button href="/discover/recipes/new">Add a recipe</Button>}>{show === 'fav' ? 'Tap the heart on a recipe to keep it here.' : 'Write down a dish you cook often. We work out the calories.'}</Empty>}</Card></div>; }}</Load></div>
  );
}
