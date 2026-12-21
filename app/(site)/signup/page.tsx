import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthAside } from '@/components/marketing/auth-aside';
import { SignupForm } from '@/components/marketing/signup-form';
import { getWebSessionUser } from '@/lib/web-session';

export default async function SignupPage() {
    const user = await getWebSessionUser();
    if (user) {
        redirect('/account');
    }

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
                    <SignupForm />
                </div>
            </div>
        </div>
    );
}