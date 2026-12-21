import { AccountTokenForm } from '@/components/marketing/account-token-form';
export const metadata = { title: 'Verify email', robots: { index: false, follow: false } };
export default function Page() { return <AccountTokenForm kind="verify" />; }
