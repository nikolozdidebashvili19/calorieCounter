import { generate, personContext } from '@/lib/ai/gemini';
import { menuAnalysis } from '@/lib/ai/schemas';
import { HttpError, withUser } from '@/lib/api';
import { readImage } from '@/lib/images';
import { conflicts } from '@/lib/restrictions';

export const maxDuration = 60;
export const POST = withUser(async ({ req, user, userId }) => {
  const image = await readImage(req);
  const a = await generate({ userId, schema: menuAnalysis, image, temperature: 0.2, prompt: `${personContext(user)}\n\nThis is a restaurant menu or a plated restaurant meal. For a menu, list the dishes with their printed names and estimate a typical restaurant portion. For a meal, list each dish on the table. List likely main ingredients in English. If the menu prints calories, use those.` });
  if (a.kind === 'none' || !a.restaurantItems.length) throw new HttpError(422, 'We couldn’t read a menu or meal in this photo. Try a sharper, closer shot.', 'no_food');
  return { kind: a.kind, items: a.restaurantItems.map((i) => ({ ...i, conflicts: conflicts([i.name, i.description, ...i.ingredients], user.preferences) })) };
});
