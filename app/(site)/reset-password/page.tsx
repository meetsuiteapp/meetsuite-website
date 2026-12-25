import Link from 'next/link';
import { AuthAside } from '@/components/marketing/auth-aside';
import { AccountTokenForm } from '@/components/marketing/account-token-form';

export const metadata = { title: 'Reset password', robots: { index: false, follow: false } };

export default function Page() {
    return (
        <div className="au o" role="dialog" aria-modal="true" aria-label="Account">
            <div className="ag" id="ag">
                <AuthAside />
                <div className="ar">
                    <div className="top2">
                        <Link className="logo" href="/">
                            <span className="mk" />
                            MeetSuite
                        </Link>
                        <Link className="btn" href="/">
                            Back to site
                        </Link>
                    </div>
                    <AccountTokenForm kind="reset" />
                </div>
            </div>
        </div>
    );
}
