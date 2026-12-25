import { found, withUser } from '@/lib/api';
import { WaterEntry } from '@/models';
export const DELETE = withUser(async ({ userId, params }) => { found(await WaterEntry.findOneAndDelete({ _id: params.id, userId })); });
