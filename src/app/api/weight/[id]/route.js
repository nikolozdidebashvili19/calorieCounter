import { body, found, withUser } from '@/lib/api';
import { weightSchema } from '@/lib/schemas';
import { WeightEntry } from '@/models';

export const PATCH = withUser(async ({ req, userId, params }) => found(await WeightEntry.findOneAndUpdate({ _id: params.id, userId }, { $set: await body(req, weightSchema.partial()) }, { returnDocument: 'after' })));
export const DELETE = withUser(async ({ userId, params }) => { found(await WeightEntry.findOneAndDelete({ _id: params.id, userId })); });
