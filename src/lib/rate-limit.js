import 'server-only';
import { RateLimit } from '@/models';

/** Fixed-window counter in MongoDB, so limits hold across serverless instances. */
export async function allow(key, max, windowSeconds) {
  const slot = Math.floor(Date.now() / 1000 / windowSeconds);
  const id = `${key}:${slot}`;
  const update = () => RateLimit.findOneAndUpdate({ _id: id }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * windowSeconds * 1000) } }, { upsert: true, returnDocument: 'after' });
  const doc = await update().catch((e) => { if (e.code === 11000) return update(); throw e; });
  return doc.count <= max;
}
export const clientIp = (req) => (req?.headers?.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
