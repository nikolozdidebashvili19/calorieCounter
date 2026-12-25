import { body, found, withUser } from '@/lib/api';
import { groceryPatch } from '@/lib/schemas';
import { GroceryList } from '@/models';

const own = (userId, id) => ({ userId, active: true, 'items._id': id });
export const PATCH = withUser(async ({ req, userId, params }) => {
  const d = await body(req, groceryPatch);
  return found(await GroceryList.findOneAndUpdate(own(userId, params.id), { $set: Object.fromEntries(Object.entries(d).map(([k, v]) => [`items.$.${k}`, v])) }, { returnDocument: 'after' }));
});
export const DELETE = withUser(async ({ userId, params }) => found(await GroceryList.findOneAndUpdate(own(userId, params.id), { $pull: { items: { _id: params.id } } }, { returnDocument: 'after' })));
