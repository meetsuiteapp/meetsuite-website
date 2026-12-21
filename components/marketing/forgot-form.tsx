'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';

export function ForgotForm() {
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [done, setDone] = useState(false);
    const [formHidden, setFormHidden] = useState(false);

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError('');
        setLoading(true);
        const form = e.currentTarget;
        const data = new FormData(form);
        const nextEmail = String(data.get('e') ?? '').trim().toLowerCase();
        const response = await fetch('/api/auth/forgot', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: nextEmail }),
        });
        const json = (await response.json().catch(() => ({}))) as { error?: string; devResetLink?: string };
        if (json.devResetLink) {
            console.info('[dev] Password reset link:', json.devResetLink);
        }
        setLoading(false);
        if (!response.ok) {
            setError(json.error ?? 'Enter a valid email address.');
            return;
        }
        setEmail(nextEmail);
        setFormHidden(true);
        setDone(true);
    }

    return (
        <div className="fw av" id="v-forgot">
            <h1>Reset your password</h1>
            <p className="mu" style={{ margin: '8px 0 0' }}>
                Enter your email and we’ll send you a reset link.
            </p>
            <form
                className="fm"
                id="f-forgot"
                noValidate
                onSubmit={onSubmit}
                hidden={formHidden}
            >
                <label>
                    Work email
                    <input name="e" type="email" autoComplete="email" placeholder="you@company.com" />
                    <small />
                </label>
                <p className="fe" role="alert">
                    {error}
                </p>
                <button className="btn p l sb" type="submit" disabled={loading}>
                    {loading ? 'Please wait...' : 'Send reset link'}
                </button>
            </form>
            <div className="ok" id="fg-done" hidden={!done} style={{ marginTop: 24 }}>
                Check your inbox. If an account exists for <b id="fg-em">{email}</b>, a reset link is on its way.{' '}
                <a
                    href="#"
                    id="fg-back"
                    style={{ textDecoration: 'underline' }}
                    onClick={(e) => {
                        e.preventDefault();
                        setDone(false);
                        setFormHidden(false);
                    }}
                >
                    Use a different email
                </a>
            </div>
            <p className="sw2">
                <Link href="/login">Back to sign in</Link>
            </p>
        </div>
    );
}