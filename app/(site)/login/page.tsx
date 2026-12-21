import Link from 'next/link';
import { Suspense } from 'react';
import { AuthAside } from '@/components/marketing/auth-aside';
import { LoginForm } from '@/components/marketing/login-form';
import { redirect } from 'next/navigation';
import { getWebSessionUser } from '@/lib/web-session';

export default async function LoginPage() {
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
                    <Suspense fallback={<p className="mu">Loading…</p>}>
                        <LoginForm />
                    </Suspense>
                </div>
            </div>
        </div>
    );
}