'use client';

import { useEffect, useRef, useState } from 'react';

type Status = 'loading' | 'redirecting' | 'success' | 'error';

export default function DesktopCallbackPage() {
    const [status, setStatus] = useState<Status>('loading');
    const [message, setMessage] = useState('Preparing desktop handoff…');
    const [errorDetails, setErrorDetails] = useState<string | null>(null);
    const started = useRef(false);

    useEffect(() => {
        if (started.current) return;
        started.current = true;
        async function run() {
            try {
                setStatus('loading');
                setMessage('Preparing secure sign-in…');
                const params = new URLSearchParams(window.location.search);
                const challenge = params.get('challenge'), state = params.get('state');
                if (!challenge || !state) throw new Error('Open Log in from MeetSuite to connect this browser session.');

                const response = await fetch('/api/auth/desktop-authorize', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ challenge, state }),
                });

                const data = (await response.json().catch(() => ({}))) as {
                    code?: string;
                    state?: string;
                    error?: string;
                };

                if (!response.ok) {
                    throw new Error(data.error || `Server error (${response.status})`);
                }
                if (!data.code || data.state !== state) {
                    throw new Error('No valid sign-in code received');
                }

                setStatus('redirecting');
                setMessage('Opening MeetSuite…');

                const deepLink = new URL('businesssuite://auth-callback');
                deepLink.searchParams.set('code', data.code);
                deepLink.searchParams.set('state', state);
                window.location.href = deepLink.toString();

                await new Promise((resolve) => setTimeout(resolve, 2000));
                setStatus('success');
                setMessage('You can close this tab and return to MeetSuite.');
            } catch (err: unknown) {
                setStatus('error');
                setMessage('Could not connect to the desktop app');
                setErrorDetails(err instanceof Error ? err.message : 'Unknown error');
            }
        }

        void run();
    }, []);

    return (
        <div className="dev-auth-wrap">
            <div className="dev-auth-card dev-auth-status">
                {status === 'loading' || status === 'redirecting' ? <div className="spinner" aria-hidden /> : null}
                <h1>
                    {status === 'success' && 'Return to MeetSuite'}
                    {status === 'error' && 'Connection failed'}
                    {(status === 'loading' || status === 'redirecting') && 'Handing off to desktop'}
                </h1>
                <p>{message}</p>
                {errorDetails ? <div className="dev-auth-error">{errorDetails}</div> : null}
                {status === 'error' ? (
                    <button
                        type="button"
                        className="ms-btn ms-btn--secondary"
                        style={{ marginTop: 12 }}
                        onClick={() => window.location.reload()}
                    >
                        Try again
                    </button>
                ) : null}
                {status === 'success' ? (
                    <p style={{ fontSize: '0.85rem', color: 'var(--ms-text-secondary, #9aa8bc)' }}>
                        If MeetSuite did not open, launch the installed app and select Log in again.
                    </p>
                ) : null}
            </div>
        </div>
    );
}
