import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import Onboarding from '@/components/onboarding';
import { connect } from '@/lib/db';
import { presentUser } from '@/lib/me';
import { User } from '@/models';

export const metadata = { title: 'Set up' };
export default async function Page() {
  const id = (await auth())?.user?.id;
  if (!id) redirect('/login');
  await connect();
  const user = await User.findById(id);
  if (!user) redirect('/login');
  if (user.onboardedAt) redirect('/home');
  return <Onboarding user={JSON.parse(JSON.stringify(presentUser(user)))} />;
}
