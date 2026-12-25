import { HttpError, json, withUser } from '@/lib/api';
import { readImage, storeImage } from '@/lib/images';
import { allow } from '@/lib/rate-limit';

export const POST = withUser(async ({ req, userId }) => {
  if (!(await allow(`img:${userId}`, 100, 86_400))) throw new HttpError(429, 'You’ve reached today’s photo limit. You can still save the meal without a photo.');
  const doc = await storeImage(userId, await readImage(req));
  return json({ url: `/api/images/${doc._id}` }, 201);
});
