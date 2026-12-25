import 'server-only';
import { GroceryList } from '@/models';
import { groceryCategory } from './foods';
import { mergeItems } from './grocery';

export async function activeList(userId) {
  const get = () => GroceryList.findOneAndUpdate({ userId, active: true }, { $setOnInsert: { items: [] } }, { upsert: true, returnDocument: 'after' });
  return get().catch((e) => { if (e.code === 11000) return get(); throw e; });
}
export async function addToList(userId, additions) {
  const list = await activeList(userId);
  const items = list.items.map((i) => i.toObject());
  mergeItems(items, additions, groceryCategory);
  list.items = items;
  return list.save();
}
