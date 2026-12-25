import bcrypt from 'bcryptjs';
import { body, handle, HttpError, json } from '@/lib/api';
import { allow, clientIp } from '@/lib/rate-limit';
import { registerSchema } from '@/lib/schemas';
import { User } from '@/models';

export const POST = handle(async (req) => {
  const { name, email, password } = await body(req, registerSchema);
  if (!(await allow(`register:${clientIp(req)}`, 20, 3600))) throw new HttpError(429, 'Too many attempts. Please try again in an hour.');
  const taken = () => new HttpError(409, 'An account with this email already exists. Try signing in.', 'email_taken');
  if (await User.exists({ email })) throw taken();
  try {
    await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), consentAt: new Date() });
  } catch (e) { if (e.code === 11000) throw taken(); throw e; }
  return json({ ok: true }, 201);
});
