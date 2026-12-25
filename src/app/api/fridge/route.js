import { body, withUser } from '@/lib/api';
import { fridgeSchema } from '@/lib/schemas';
import { FridgeInventory } from '@/models';

const empty = { ingredients: [], lastScannedAt: null };
export const GET = withUser(async ({ userId }) => (await FridgeInventory.findOne({ userId }).lean()) ?? empty);
export const PUT = withUser(async ({ req, userId }) => {
  const { ingredients, scanned } = await body(req, fridgeSchema);
  return FridgeInventory.findOneAndUpdate({ userId }, { $set: { ingredients, ...(scanned && { lastScannedAt: new Date() }) } }, { upsert: true, returnDocument: 'after' });
});
