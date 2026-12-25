import 'server-only';
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { connect } from '@/lib/db';
import { allow, clientIp } from '@/lib/rate-limit';
import { credentialsSchema } from '@/lib/schemas';
import { User } from '@/models';

class TooMany extends CredentialsSignin { code = 'rate_limited'; }
// Compared against when the email is unknown, so timing does not reveal which emails have accounts.
const DUMMY = '$2b$12$tUqVUAlb9WqrmrY3ZWlx/Ovu5DJRzpXt2/sKn3OmQoX/GedAHAXfu';
export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: 'jwt', maxAge: 30 * 86_400 },
  pages: { signIn: '/login', error: '/login' },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw, req) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        await connect();
        if (!(await allow(`login:${email}`, 10, 900)) || !(await allow(`login-ip:${clientIp(req)}`, 50, 900))) throw new TooMany();
        const user = await User.findOne({ email }).select('+passwordHash');
        const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY);
        return ok && user?.passwordHash ? { id: String(user._id), name: user.name, email: user.email } : null;
      },
    }),
    ...(googleEnabled ? [Google] : []),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account.provider !== 'google') return true;
      if (!profile?.email_verified) return false;
      await connect();
      const email = profile.email.toLowerCase();
      const existing = await User.findOne({ email }).select('+googleId +passwordHash');
      // Emails are not verified at registration, so never merge Google into a password account automatically.
      if (existing && existing.googleId !== profile.sub) return '/login?error=UsePassword';
      const doc = existing ?? (await User.create({ email, name: profile.given_name || profile.name || 'Friend', googleId: profile.sub }));
      user.id = String(doc._id);
      return true;
    },
    jwt({ token, user }) { if (user) token.uid = user.id; return token; },
    session({ session, token }) { session.user.id = token.uid; return session; },
  },
});
