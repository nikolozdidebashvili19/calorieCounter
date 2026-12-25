import { generate, personContext } from '@/lib/ai/gemini';
import { recipeHelp } from '@/lib/ai/schemas';
import { body, withUser } from '@/lib/api';
import { conflicts } from '@/lib/restrictions';
import { z } from 'zod';

export const maxDuration = 60;
const schema = z.object({ name: z.string().trim().min(1, 'Name the recipe first').max(120), servings: z.coerce.number().int().min(1).max(50), ingredients: z.array(z.string().max(100)).max(50) });
export const POST = withUser(async ({ req, user, userId }) => {
  const d = await body(req, schema);
  const r = await generate({ userId, schema: recipeHelp, prompt: `${personContext(user)}\n\nSuggest ingredient weights in grams and cooking steps for this recipe (data): ${JSON.stringify(d)}. Keep the ingredients already listed and add only what is needed. Do not number the steps.` });
  const safe = r.ingredients.filter((i) => !conflicts([i.name, i.englishName], user.preferences).length);
  return { ingredients: safe, instructions: safe.length === r.ingredients.length ? r.instructions : [] };
});
