import { generate, personContext } from '@/lib/ai/gemini';
import { fridgeAnalysis } from '@/lib/ai/schemas';
import { HttpError, withUser } from '@/lib/api';
import { readImage } from '@/lib/images';
import { ingredientKey } from '@/lib/text';

export const maxDuration = 60;
export const POST = withUser(async ({ req, user, userId }) => {
  const image = await readImage(req); // analysed in memory only, never stored
  const { ingredients } = await generate({ userId, schema: fridgeAnalysis, image, temperature: 0.2, prompt: `${personContext(user)}\n\nList the food ingredients visible in this fridge or kitchen photo. Report only what you can see; use low confidence for closed containers and partly hidden items. Never comment on freshness, safety or expiry dates.` });
  if (!ingredients.length) throw new HttpError(422, 'We couldn’t make out any ingredients. Try a brighter photo with the door fully open, or type them in.', 'no_food');
  const unique = new Map();
  for (const i of ingredients) { const k = ingredientKey(i.englishName); if (!unique.has(k) || unique.get(k).confidence < i.confidence) unique.set(k, i); }
  return { ingredients: [...unique.values()].sort((a, b) => b.confidence - a.confidence) };
});
