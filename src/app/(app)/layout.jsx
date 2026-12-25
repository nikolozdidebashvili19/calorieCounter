import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import Shell from '@/components/shell';
import { connect } from '@/lib/db';
import { presentUser } from '@/lib/me';
import { User } from '@/models';

export default async function AppLayout({ children }) {
  const id = (await auth())?.user?.id;
  if (!id) redirect('/login');
  await connect();
  const user = await User.findById(id);
  if (!user) redirect('/login?signedout=1');
  if (!user.onboardedAt) redirect('/onboarding');
  return <Shell user={JSON.parse(JSON.stringify(presentUser(user)))}>{children}</Shell>;
}
