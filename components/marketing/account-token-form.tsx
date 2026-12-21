'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { PasswordField } from './password-field';

export function AccountTokenForm({ kind }: { kind: 'verify' | 'reset' }) {
    const [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(false), [needsCode, setNeedsCode] = useState(false);
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); setBusy(true); setError('');
        const data = new FormData(event.currentTarget);
        try {
            const token = new URLSearchParams(location.search).get('token');
            if (!token) throw new Error('This link is missing its token. Request a new link.');
            const response = await fetch('/api/auth/' + (kind === 'verify' ? 'verify-email' : 'reset-password'), {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, newPassword: data.get('p'), ...(data.get('c') ? { code: String(data.get('c')).trim() } : {}) }),
            });
            const result = await response.json();
            if (!response.ok) { if (result.mfaRequired) setNeedsCode(true); throw new Error(result.error || 'Could not complete this request.'); }
            setDone(true); history.replaceState(null, '', location.pathname);
        } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); }
        finally { setBusy(false); }
    }
    return <div className="fw av"><h1>{kind === 'verify' ? 'Verify your email' : 'Reset your password'}</h1>
        {done ? <p className="ok">{kind === 'verify' ? 'Email verified.' : 'Password updated.'} You can now sign in.</p> : <form className="fm" onSubmit={submit}>
            {kind === 'reset' && <PasswordField name="p" autoComplete="new-password" placeholder="At least 8 characters" withMeter />}
            {kind === 'reset' && needsCode && <label>Authenticator or recovery code<input name="c" inputMode="numeric" autoComplete="one-time-code" maxLength={16} required /></label>}
            <p className="fe" role="alert">{error}</p><button className="btn p l sb" disabled={busy}>{busy ? 'Please wait…' : kind === 'verify' ? 'Verify email' : 'Update password'}</button>
        </form>}
        <p className="sw2"><Link href="/login">Back to sign in</Link></p>
    </div>;
}
