import { AccountTokenForm } from '@/components/marketing/account-token-form';
export const metadata = { title: 'Reset password', robots: { index: false, follow: false } };
export default function Page() { return <AccountTokenForm kind="reset" />; }
