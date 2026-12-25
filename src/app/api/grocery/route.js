import { body, json, withUser } from '@/lib/api';
import { activeList, addToList } from '@/lib/grocery-store';
import { grocerySchema } from '@/lib/schemas';
import { GroceryList } from '@/models';

export const GET = withUser(async ({ userId }) => {
  const [list, previous] = await Promise.all([activeList(userId), GroceryList.find({ userId, active: false }).sort('-createdAt').limit(10).lean()]);
  return { list, previous };
});
export const POST = withUser(async ({ req, userId }) => json(await addToList(userId, (await body(req, grocerySchema)).items), 201));
