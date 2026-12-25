import { body, found, HttpError, withUser } from '@/lib/api';
import { addDays, weekStart } from '@/lib/dates';
import { activeList, addToList } from '@/lib/grocery-store';
import { availableNames, getPlan, missingForMeals } from '@/lib/plan';
import { day, objectId } from '@/lib/schemas';
import { GroceryList } from '@/models';
import { z } from 'zod';

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('finish') }),
  z.object({ action: z.literal('reuse'), id: objectId }),
  z.object({ action: z.literal('from-plan'), week: day, from: day.optional() }),
]);
export const POST = withUser(async ({ req, userId }) => {
  const d = await body(req, schema);
  if (d.action === 'finish') {
    const list = await activeList(userId);
    if (!list.items.length) throw new HttpError(400, 'Your list is already empty.');
    list.active = false;
    await list.save();
    return activeList(userId);
  }
  if (d.action === 'reuse') {
    const old = found(await GroceryList.findOne({ _id: d.id, userId, active: false }).lean());
    return addToList(userId, old.items.map(({ name, quantity, category }) => ({ name, quantity, category, source: `list:${old._id}` })));
  }
  const plan = await getPlan(userId, weekStart(d.week));
  const from = d.from ?? addDays(d.week, -7);
  const additions = missingForMeals(plan.meals.filter((m) => m.day >= from), await availableNames(userId));
  const list = additions.length ? await addToList(userId, additions) : await activeList(userId);
  return { ...list.toObject(), needed: additions.length };
});
