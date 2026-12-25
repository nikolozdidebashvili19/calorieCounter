import { body, json, withUser } from '@/lib/api';
import { weightSchema } from '@/lib/schemas';
import { WeightEntry } from '@/models';

export const GET = withUser(({ userId }) => WeightEntry.find({ userId }).sort({ day: -1, createdAt: -1 }).limit(400).lean());
export const POST = withUser(async ({ req, userId }) => json(await WeightEntry.create({ ...(await body(req, weightSchema)), userId, date: new Date() }), 201));
