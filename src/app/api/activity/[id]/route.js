import { body, found, withUser } from '@/lib/api';
import { activitySchema } from '@/lib/schemas';
import { ActivityEntry } from '@/models';

export const PATCH = withUser(async ({ req, userId, params }) => found(await ActivityEntry.findOneAndUpdate({ _id: params.id, userId }, { $set: await body(req, activitySchema.partial()) }, { returnDocument: 'after' })));
export const DELETE = withUser(async ({ userId, params }) => { found(await ActivityEntry.findOneAndDelete({ _id: params.id, userId })); });
