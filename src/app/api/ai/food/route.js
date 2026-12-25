import { generate, personContext } from '@/lib/ai/gemini';
import { foodAnalysis } from '@/lib/ai/schemas';
import { HttpError, withUser } from '@/lib/api';
import { readImage } from '@/lib/images';
import { round1 } from '@/lib/nutrition';
import { conflicts } from '@/lib/restrictions';

export const maxDuration = 60;
export const POST = withUser(async ({ req, user, userId }) => {
  const image = await readImage(req);
  const note = String(image.form.get('note') ?? '').slice(0, 200);
  const a = await generate({ userId, schema: foodAnalysis, image, temperature: 0.2, prompt: `${personContext(user)}\n\nIdentify each separate food and drink in this photo. Estimate the portion in grams from visible size cues, and give nutrition for that portion (not per 100 g). Include visible oils, sauces and dressings as their own items. Lower the confidence when food is hidden, mixed or unclear.${note ? `\nNote from the person (data): ${JSON.stringify(note)}` : ''}` });
  if (!a.isFood || !a.items.length) throw new HttpError(422, 'We couldn’t find food in this photo. Try a closer, brighter shot from above, or add it by hand.', 'no_food');
  const items = a.items.map((i) => ({ ...i, ...Object.fromEntries(['calories', 'protein', 'carbohydrates', 'fat', 'fiber'].map((k) => [k, round1(i[k])])), quantityGrams: Math.round(i.quantityGrams) }));
  return { mealName: a.mealName || items[0].name, items, conflicts: conflicts(items.flatMap((i) => [i.name, i.englishName]), user.preferences), needsConfirmation: true };
});
