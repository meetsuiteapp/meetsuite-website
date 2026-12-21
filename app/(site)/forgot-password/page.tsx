import Link from 'next/link';
import { AuthAside } from '@/components/marketing/auth-aside';
import { ForgotForm } from '@/components/marketing/forgot-form';

export default function ForgotPasswordPage() {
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
                    <ForgotForm />
                </div>
            </div>
        </div>
    );
}