import { body, withUser } from '@/lib/api';
import { calculateRecipe } from '@/lib/foods';
import { ingredientSchema } from '@/lib/schemas';
import { z } from 'zod';

const schema = z.object({ ingredients: z.array(ingredientSchema).max(50), servings: z.coerce.number().int().min(1).max(50) });
export const POST = withUser(async ({ req }) => { const d = await body(req, schema); return calculateRecipe(d.ingredients, d.servings); });
