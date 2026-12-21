'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { useMarketingToast } from '@/components/marketing/marketing-toast';
import { startOAuthSignIn } from '@/components/marketing/oauth-sign-in';
import { PasswordField } from '@/components/marketing/password-field';

export function LoginForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const isDesktop = searchParams.get('desktop') === 'true';
    const { toast } = useMarketingToast();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [needsCode, setNeedsCode] = useState(false);
    const [needsVerification, setNeedsVerification] = useState(false);
    const [resent, setResent] = useState(false);
    const redirectNotice = (() => {
        const code = searchParams.get('error');
        if (code === 'mfa-required') return 'This account uses two-step verification. Sign in with your email, password and authenticator code.';
        if (code === 'existing-account') return 'An account with this email already exists. Sign in with your password.';
        if (code === 'oauth') return 'Social sign-in did not complete. Please try again.';
        if (searchParams.get('notice') === 'verify-email') return 'Check your email to verify your address, then sign in.';
        return '';
    })();

    async function resendVerification(form: HTMLFormElement | null) {
        const email = String(new FormData(form ?? undefined).get('e') ?? '').trim().toLowerCase();
        if (!email) { setError('Enter your email above, then resend.'); return; }
        const response = await fetch('/api/auth/resend-verification', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
        if (response.ok) { setResent(true); setError(''); } else setError('Could not send the email. Please try again shortly.');
    }

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setError('');
        const form = e.currentTarget;
        const data = new FormData(form);
        const email = String(data.get('e') ?? '').trim().toLowerCase();
        const password = String(data.get('p') ?? '');
        const remember = data.get('r') === 'on';
        const code = String(data.get('c') ?? '').trim();

        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email, password, remember, ...(code ? { code } : {}) }),
        });
        const json = (await response.json().catch(() => ({}))) as { error?: string; name?: string; mfaRequired?: boolean; needsVerification?: boolean };
        setLoading(false);
        if (!response.ok) {
            if (json.mfaRequired) setNeedsCode(true);
            setNeedsVerification(Boolean(json.needsVerification));
            setError(json.error ?? 'Sign-in failed.');
            return;
        }

        const first = (json.name ?? email.split('@')[0]).split(' ')[0];
        toast(`Welcome back, ${first}`);
        if (isDesktop) {
            router.push('/desktop-callback?' + searchParams.toString());
            return;
        }
        router.push('/account');
        router.refresh();
    }

    return (
        <div className="fw av" id="v-login">
            <h1>Welcome back</h1>
            <p className="mu" style={{ margin: '8px 0 0' }}>
                Sign in to open your briefs, calls and follow-ups.
            </p>
            <form className="fm" id="f-login" noValidate onSubmit={onSubmit}>
                <div className="sc2">
                    <button
                        type="button"
                        className="btn"
                        data-sp="google"
                        onClick={() => void startOAuthSignIn('google', toast)}
                    >
                        <b>G</b>Google
                    </button>
                    <button
                        type="button"
                        className="btn"
                        data-sp="microsoft"
                        onClick={() => void startOAuthSignIn('microsoft', toast)}
                    >
                        <b>M</b>Microsoft
                    </button>
                </div>
                <div className="dv">or sign in with email</div>
                <label>
                    Work email
                    <input name="e" type="email" autoComplete="email" placeholder="you@company.com" />
                    <small />
                </label>
                <PasswordField name="p" autoComplete="current-password" placeholder="Your password" />
                {needsCode && (
                    <label>
                        Authenticator or recovery code
                        <input name="c" inputMode="numeric" autoComplete="one-time-code" maxLength={16} placeholder="6-digit or recovery code" autoFocus />
                        <small />
                    </label>
                )}
                <div className="rm">
                    <label className="ck">
                        <input type="checkbox" name="r" defaultChecked /> Remember me
                    </label>
                    <Link href="/forgot-password">Forgot password?</Link>
                </div>
                <p className="fe" role="alert">
                    {error || redirectNotice}
                </p>
                {needsVerification && !resent && (
                    <button type="button" className="btn" onClick={(e) => void resendVerification(e.currentTarget.form)}>
                        Resend verification email
                    </button>
                )}
                {resent && <p className="ok">If that address has an unverified account, a new link is on its way.</p>}
                <button className="btn p l sb" type="submit" disabled={loading}>
                    {loading ? 'Please wait...' : 'Sign in'}
                </button>
            </form>
            <p className="sw2">
                New to MeetSuite? <Link href={'/signup?' + searchParams.toString()}>Create an account</Link>
            </p>
        </div>
    );
}
