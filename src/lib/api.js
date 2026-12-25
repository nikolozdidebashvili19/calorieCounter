import 'server-only';
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { User } from '@/models';
import { connect } from './db';
import { isDay, toDay } from './dates';
import { firstIssue, objectId } from './schemas';

export class HttpError extends Error {
  constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}
export const notFound = () => new HttpError(404, 'We couldn’t find that. It may have been deleted.');
export const json = (data, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });

export const handle = (fn) => async (req, ctx) => {
  try {
    await connect();
    const out = await fn(req, ctx);
    return out instanceof Response ? out : json(out ?? { ok: true });
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status);
    console.error(`${req.method} ${new URL(req.url).pathname}`, e);
    return json({ error: 'Something went wrong on our side. Please try again.' }, 500);
  }
};

/** Wraps a route so it only runs for a signed-in user that still exists. Handlers must scope every query with `userId`. */
export const withUser = (fn) => handle(async (req, ctx) => {
  const session = await auth();
  const id = session?.user?.id;
  const user = id && objectId.safeParse(id).success ? await User.findById(id) : null;
  if (!user) throw new HttpError(401, 'Please sign in to continue.', 'unauthenticated');
  const params = (await ctx?.params) ?? {};
  if (params.id && !objectId.safeParse(params.id).success) throw notFound();
  return fn({ req, user, userId: user._id, params, query: new URL(req.url).searchParams });
});

export async function body(req, schema) {
  const data = await req.json().catch(() => { throw new HttpError(400, 'The request was not valid JSON.'); });
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new HttpError(400, firstIssue(parsed.error), 'invalid');
  return parsed.data;
}
export const dayParam = (query, name = 'day') => {
  const v = query.get(name);
  if (v == null) return toDay();
  if (!isDay(v)) throw new HttpError(400, 'Enter a valid date.');
  return v;
};
export const found = (doc) => { if (!doc) throw notFound(); return doc; };
