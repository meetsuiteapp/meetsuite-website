'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { useMarketingToast } from '@/components/marketing/marketing-toast';
import { startOAuthSignIn } from '@/components/marketing/oauth-sign-in';
import { PasswordField } from '@/components/marketing/password-field';

export function SignupForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useMarketingToast();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError('');
        const form = e.currentTarget;
        const data = new FormData(form);
        if (data.get('c') !== 'on') {
            setError('Please accept the terms to continue.');
            return;
        }
        setLoading(true);
        const response = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                name: String(data.get('n') ?? ''),
                email: String(data.get('e') ?? ''),
                password: String(data.get('p') ?? ''),
            }),
        });
        const json = (await response.json().catch(() => ({}))) as { error?: string; name?: string; requiresVerification?: boolean };
        setLoading(false);
        if (!response.ok) {
            setError(json.error ?? 'Could not create account.');
            return;
        }
        if (json.requiresVerification) {
            toast('Check your inbox to verify your email, then sign in.');
            router.push('/login?' + searchParams.toString());
            return;
        }
        const first = (json.name ?? 'there').split(' ')[0];
        toast(`Welcome, ${first}`);
        router.push(searchParams.get('desktop') === 'true' ? '/desktop-callback?' + searchParams.toString() : '/account');
        router.refresh();
    }

    return (
        <div className="fw av" id="v-signup">
            <h1>Create your account</h1>
            <p className="mu" style={{ margin: '8px 0 0' }}>
                Start free. No credit card required.
            </p>
            <form className="fm" id="f-signup" noValidate onSubmit={onSubmit}>
                <div className="sc2">
                    <button type="button" className="btn" onClick={() => void startOAuthSignIn('google', toast)}>
                        <b>G</b>Google
                    </button>
                    <button type="button" className="btn" onClick={() => void startOAuthSignIn('microsoft', toast)}>
                        <b>M</b>Microsoft
                    </button>
                </div>
                <div className="dv">or sign up with email</div>
                <label>
                    Full name
                    <input name="n" autoComplete="name" placeholder="Your name" />
                    <small />
                </label>
                <label>
                    Work email
                    <input name="e" type="email" autoComplete="email" placeholder="you@company.com" />
                    <small />
                </label>
                <PasswordField
                    name="p"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    withMeter
                />
                <label className="ck">
                    <input type="checkbox" name="c" /> I agree to the Terms of Service and Privacy Policy.
                </label>
                <p className="fe" role="alert">
                    {error}
                </p>
                <button className="btn p l sb" type="submit" disabled={loading}>
                    {loading ? 'Please wait...' : 'Create account'}
                </button>
            </form>
            <p className="sw2">
                Already have an account? <Link href={'/login?' + searchParams.toString()}>Sign in</Link>
            </p>
        </div>
    );
}
