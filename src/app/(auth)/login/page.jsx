import { googleEnabled } from '@/auth';
import { LoginForm } from '@/components/auth-form';
export const metadata = { title: 'Sign in' };
export default async function Page({ searchParams }) { return <LoginForm googleEnabled={googleEnabled} error={(await searchParams).error} />; }
