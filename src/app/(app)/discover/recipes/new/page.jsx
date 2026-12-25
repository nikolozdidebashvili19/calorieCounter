import RecipeForm from '@/components/recipe-form';
import { PageHeader } from '@/components/ui';
export const metadata = { title: 'New recipe' };
export default function Page() { return <div className="mx-auto max-w-2xl"><PageHeader title="New recipe" back="/discover/recipes" /><RecipeForm /></div>; }
