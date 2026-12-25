import { body, json, withUser } from '@/lib/api';
import { waterSchema } from '@/lib/schemas';
import { WaterEntry } from '@/models';

export const POST = withUser(async ({ req, userId }) => json(await WaterEntry.create({ ...(await body(req, waterSchema)), userId, date: new Date() }), 201));
