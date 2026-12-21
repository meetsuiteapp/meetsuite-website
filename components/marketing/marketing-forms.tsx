'use client';

import { FormEvent, useState } from 'react';

export function ContactForm() {
    const [done, setDone] = useState(false);
    const [consentError, setConsentError] = useState('');

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const consent = data.get('c') === 'on';
        if (!consent) {
            setConsentError('Please accept the privacy policy to continue.');
            return;
        }
        setConsentError('');
        const response = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                name: String(data.get('n') ?? ''),
                email: String(data.get('e') ?? ''),
                topic: String(data.get('t') ?? ''),
                message: String(data.get('m') ?? ''),
                consent: true,
            }),
        });
        const json = (await response.json().catch(() => ({}))) as { error?: string };
        if (!response.ok) {
            setConsentError(json.error ?? 'Could not send your message.');
            return;
        }
        setDone(true);
    }

    if (done) {
        return (
            <div className="ok rv">
                Thanks, your message is on its way. We reply within one business day.
            </div>
        );
    }

    return (
        <form className="fm rv" id="cf" noValidate onSubmit={onSubmit}>
            <div className="r2">
                <label>
                    Name
                    <input name="n" autoComplete="name" placeholder="Your name" />
                    <small />
                </label>
                <label>
                    Work email
                    <input name="e" type="email" autoComplete="email" placeholder="you@company.com" />
                    <small />
                </label>
            </div>
            <label>
                Topic
                <select name="t" defaultValue="Sales and pricing">
                    <option>Sales and pricing</option>
                    <option>Support</option>
                    <option>Security and privacy</option>
                    <option>Partnership</option>
                    <option>Something else</option>
                </select>
            </label>
            <label>
                Message
                <textarea name="m" rows={5} placeholder="How can we help?" />
                <small />
            </label>
            <label className="ck">
                <input type="checkbox" name="c" /> I agree to the Privacy Policy and to be contacted about my
                request.
            </label>
            <small id="ce">{consentError}</small>
            <button className="btn p l" type="submit">
                Send message
            </button>
        </form>
    );
}

export function WaitlistForm() {
    const [done, setDone] = useState(false);
    const [error, setError] = useState('');

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const email = String(data.get('email') ?? '').trim();
        const response = await fetch('/api/waitlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email }),
        });
        const json = (await response.json().catch(() => ({}))) as { error?: string };
        if (!response.ok) {
            setError(json.error ?? 'Enter a valid email.');
            return;
        }
        setDone(true);
        setError('');
    }

    if (done) {
        return <strong>Thanks, you’re on the list. We’ll be in touch soon.</strong>;
    }

    return (
        <form id="wf" noValidate onSubmit={onSubmit}>
            <input
                name="email"
                type="email"
                placeholder={error || 'Work email'}
                aria-label="Work email"
                onChange={() => setError('')}
            />
            {error ? (
                <p className="fe" role="alert">
                    {error}
                </p>
            ) : null}
            <button className="btn" type="submit">
                Join early access
            </button>
        </form>
    );
}