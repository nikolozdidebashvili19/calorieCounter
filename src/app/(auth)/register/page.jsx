import { googleEnabled } from '@/auth';
import { RegisterForm } from '@/components/auth-form';
export const metadata = { title: 'Create account' };
export const dynamic = 'force-dynamic';
export default function Page() { return <RegisterForm googleEnabled={googleEnabled} />; }
