import { body, found, json, withUser } from '@/lib/api';
import { releaseImage } from '@/lib/images';
import { day, entrySchema } from '@/lib/schemas';
import { FoodEntry, MealPlan } from '@/models';
import { z } from 'zod';

// Built without defaults, so leaving out `estimated` or `source` in an edit never resets them.
const patch = z.object({ day: entrySchema.shape.day, date: entrySchema.shape.date, mealType: entrySchema.shape.mealType, mealName: entrySchema.shape.mealName, items: entrySchema.shape.items }).partial();
export const PATCH = withUser(async ({ req, userId, params }) => {
  const data = await body(req, patch);
  return found(await FoodEntry.findOneAndUpdate({ _id: params.id, userId }, { $set: data }, { returnDocument: 'after' }));
});
/** Duplicate, optionally onto another day. */
export const POST = withUser(async ({ req, userId, params }) => {
  const target = await body(req, z.object({ day, mealType: entrySchema.shape.mealType.optional() }));
  const { _id, createdAt, ...rest } = found(await FoodEntry.findOne({ _id: params.id, userId }).lean());
  return json(await FoodEntry.create({ ...rest, ...target, mealType: target.mealType ?? rest.mealType, date: new Date() }), 201);
});
export const DELETE = withUser(async ({ userId, params }) => {
  const entry = found(await FoodEntry.findOneAndDelete({ _id: params.id, userId }));
  await MealPlan.updateOne({ userId, 'meals.entryId': entry._id }, { $set: { 'meals.$.status': 'prepared' }, $unset: { 'meals.$.entryId': 1 } });
  await releaseImage(userId, entry.imageUrl);
});
