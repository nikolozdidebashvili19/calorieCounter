import { body, json, withUser } from '@/lib/api';
import { activitySchema } from '@/lib/schemas';
import { ActivityEntry } from '@/models';

export const GET = withUser(({ userId }) => ActivityEntry.find({ userId }).sort({ day: -1, createdAt: -1 }).limit(400).lean());
export const POST = withUser(async ({ req, userId }) => json(await ActivityEntry.create({ ...(await body(req, activitySchema)), userId, date: new Date() }), 201));
