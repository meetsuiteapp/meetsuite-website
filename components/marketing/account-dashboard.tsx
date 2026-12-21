'use client';

import { MfaSettings } from '@/components/marketing/mfa-settings';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { useMarketingToast } from '@/components/marketing/marketing-toast';
import { PlainPasswordField } from '@/components/marketing/password-field';
import { loadRazorpayCheckoutScript, openRazorpayCheckout } from '@/lib/razorpay-client';

type SessionPayload = {
    email: string;
    name: string;
    plan: string;
    monthlyCallCount: number;
    callLimit: number;
    usageMeterWidth: string;
    resetsInDays: number;
    timezone: string;
};

type RecentCall = {
    id: string;
    title: string;
    durationMin: number | null;
    status: string;
    startedAt: string;
};

function formatCallWhen(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

export function AccountDashboard({ initial }: { initial: SessionPayload | null }) {
    const router = useRouter();
    const { toast } = useMarketingToast();
    const [session, setSession] = useState<SessionPayload | null>(initial);
    const [recentCalls, setRecentCalls] = useState<RecentCall[]>([]);
    const [panel, setPanel] = useState<'p-ov' | 'p-pr' | 'p-se' | 'p-bi'>('p-ov');
    const [passwordError, setPasswordError] = useState('');
    const [checkoutLoading, setCheckoutLoading] = useState(false);

    useEffect(() => {
        if (initial) return;
        void fetch('/api/auth/session', { credentials: 'include' })
            .then(async (res) => {
                if (!res.ok) {
                    router.replace('/login');
                    return null;
                }
                return res.json() as Promise<SessionPayload>;
            })
            .then((data) => {
                if (data) setSession(data);
            });
    }, [initial, router]);

    useEffect(() => {
        if (!session) return;
        void fetch('/api/account/usage', { credentials: 'include' })
            .then(async (res) => {
                if (!res.ok) return null;
                return res.json() as Promise<SessionPayload & { recentCalls?: RecentCall[] }>;
            })
            .then((data) => {
                if (!data) return;
                setSession((prev) =>
                    prev
                        ? {
                              ...prev,
                              plan: data.plan,
                              monthlyCallCount: data.monthlyCallCount,
                              callLimit: data.callLimit,
                              usageMeterWidth: data.usageMeterWidth,
                              resetsInDays: data.resetsInDays,
                          }
                        : prev,
                );
                setRecentCalls(data.recentCalls ?? []);
            });
    }, [session?.email]);

    if (!session) {
        return (
            <div className="av acct" id="v-account">
                <p className="mu" style={{ padding: 24 }}>
                    Loading your account…
                </p>
            </div>
        );
    }

    const initials = session.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    async function startProCheckout() {
        setCheckoutLoading(true);
        try {
            const response = await fetch('/api/billing/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ plan: 'pro', interval: 'month' }),
            });
            const json = (await response.json().catch(() => ({}))) as {
                error?: string;
                keyId?: string;
                orderId?: string;
                subscriptionId?: string;
                amount?: number;
                currency?: string;
                mode?: 'order' | 'subscription';
                prefill?: { name?: string; email?: string };
            };
            if (!response.ok) {
                toast(json.error ?? 'Checkout is not available yet.');
                return;
            }
            if (!json.keyId || json.amount === undefined || !json.currency) {
                toast('Checkout is not available yet.');
                return;
            }
            await loadRazorpayCheckoutScript();
            openRazorpayCheckout({
                key: json.keyId,
                amount: json.amount,
                currency: json.currency,
                name: 'MeetSuite',
                description: 'Pro plan',
                ...(json.mode === 'subscription' && json.subscriptionId
                    ? { subscription_id: json.subscriptionId }
                    : json.orderId
                      ? { order_id: json.orderId }
                      : {}),
                prefill: json.prefill,
                handler: async (payment) => {
                    const verifyRes = await fetch('/api/billing/verify', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify(payment),
                    });
                    const verifyJson = (await verifyRes.json().catch(() => ({}))) as {
                        error?: string;
                        plan?: string;
                    };
                    if (!verifyRes.ok) {
                        toast(verifyJson.error ?? 'Payment could not be verified.');
                        return;
                    }
                    toast(`You’re on ${verifyJson.plan ?? 'Pro'}.`);
                    const sessionRes = await fetch('/api/auth/session', { credentials: 'include' });
                    if (sessionRes.ok) {
                        const next = (await sessionRes.json()) as SessionPayload;
                        setSession(next);
                    }
                },
                modal: {
                    ondismiss: () => setCheckoutLoading(false),
                },
            });
        } catch {
            toast('Checkout is not available yet.');
        } finally {
            setCheckoutLoading(false);
        }
    }

    async function signOut() {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
        toast('You’ve been signed out.');
        router.push('/login');
        router.refresh();
    }

    async function onProfile(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const response = await fetch('/api/auth/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                name: String(data.get('n') ?? ''),
                timezone: String(data.get('z') ?? ''),
            }),
        });
        const json = (await response.json().catch(() => ({}))) as { error?: string; name?: string };
        if (!response.ok) {
            toast(json.error ?? 'Could not save profile.');
            return;
        }
        setSession((prev) => (prev ? { ...prev, name: json.name ?? prev.name } : prev));
        toast('Profile saved');
    }

    async function onPassword(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setPasswordError('');
        const form = e.currentTarget;
        const data = new FormData(form);
        const newPassword = String(data.get('p') ?? '');
        const confirm = String(data.get('q') ?? '');
        if (newPassword !== confirm) {
            setPasswordError('Passwords do not match.');
            return;
        }
        const response = await fetch('/api/auth/change-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                currentPassword: String(data.get('c') ?? ''),
                newPassword,
            }),
        });
        const json = (await response.json().catch(() => ({}))) as { error?: string };
        if (!response.ok) {
            setPasswordError(json.error ?? 'Could not update password.');
            return;
        }
        form.reset();
        toast('Password updated');
    }

    return (
        <div className="av acct" id="v-account">
            <div className="ab2">
                <Link className="logo" href="/">
                    <span className="mk" />
                    MeetSuite
                </Link>
                <div className="um">
                    <span className="avt ui">{initials}</span>
                    <b className="un" style={{ fontSize: '.92rem' }}>
                        {session.name}
                    </b>
                    <button className="btn" id="so" type="button" onClick={() => void signOut()}>
                        Sign out
                    </button>
                </div>
            </div>
            <div className="db">
                <nav className="dn2" aria-label="Account">
                    {(
                        [
                            ['p-ov', 'Overview'],
                            ['p-pr', 'Profile'],
                            ['p-se', 'Security'],
                            ['p-bi', 'Billing'],
                        ] as const
                    ).map(([id, label]) => (
                        <button
                            key={id}
                            type="button"
                            className={`dt${panel === id ? ' on' : ''}`}
                            data-p={id}
                            onClick={() => setPanel(id)}
                        >
                            {label}
                        </button>
                    ))}
                </nav>
                <div>
                    <div className={`dp${panel === 'p-ov' ? ' on' : ''}`} id="p-ov">
                        <h2 id="hi" style={{ fontSize: '1.8rem' }}>
                            Welcome, {session.name.split(' ')[0]}
                        </h2>
                        <p className="mu" style={{ margin: '6px 0 0' }}>
                            Here’s where your calls and plan stand today.
                        </p>
                        <div className="st3">
                            <div className="dc">
                                <span className="mu">Plan</span>
                                <b>{session.plan}</b>
                            </div>
                            <div className="dc">
                                <span className="mu">Calls this month</span>
                                <b>
                                    {session.monthlyCallCount} of {session.callLimit}
                                </b>
                                <div className="mb">
                                    <i style={{ width: session.usageMeterWidth }} />
                                </div>
                            </div>
                            <div className="dc">
                                <span className="mu">Resets in</span>
                                <b>{session.resetsInDays} days</b>
                            </div>
                        </div>
                        <div className="dc">
                            <h3>Recent calls</h3>
                            {recentCalls.length === 0 ? (
                                <p className="mu" style={{ margin: 0 }}>
                                    No calls yet. Start a session from the MeetSuite desktop app.
                                </p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    {recentCalls.map((call) => (
                                        <div className="cl f" key={call.id}>
                                            <div>
                                                <b>{call.title}</b>
                                                <br />
                                                <span className="mu">
                                                    {formatCallWhen(call.startedAt)}
                                                    {call.durationMin ? `, ${call.durationMin} min` : ''}
                                                </span>
                                            </div>
                                            <span className="tbn rc">{call.status}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                <button
                                    type="button"
                                    className="btn p"
                                    onClick={async () => {
                                        try {
                                            const response = await fetch('/api/download', { redirect: 'manual' });
                                            if (response.type === 'opaqueredirect' || response.status >= 300 && response.status < 400) { location.assign('/api/download'); return; }
                                            toast((await response.json()).error || 'Installer unavailable.');
                                        } catch { toast('Could not load the installer.'); }
                                    }}
                                >
                                    Download for Windows
                                </button>
                                <Link className="btn" href="/#pricing">
                                    See plans
                                </Link>
                            </div>
                        </div>
                    </div>
                    <div className={`dp${panel === 'p-pr' ? ' on' : ''}`} id="p-pr">
                        <div className="dc">
                            <h3>Profile</h3>
                            <form className="fm" id="f-prof" noValidate onSubmit={onProfile}>
                                <label>
                                    Full name
                                    <input name="n" autoComplete="name" defaultValue={session.name} />
                                    <small />
                                </label>
                                <label>
                                    Email
                                    <input name="e" type="email" disabled defaultValue={session.email} />
                                </label>
                                <label>
                                    Time zone
                                    <select name="z" defaultValue={session.timezone}>
                                        <option>India Standard Time (UTC+5:30)</option>
                                        <option>Greenwich Mean Time (UTC+0)</option>
                                        <option>US Eastern Time (UTC-5)</option>
                                        <option>US Pacific Time (UTC-8)</option>
                                    </select>
                                </label>
                                <button className="btn p" type="submit">
                                    Save changes
                                </button>
                            </form>
                        </div>
                    </div>
                    <div className={`dp${panel === 'p-se' ? ' on' : ''}`} id="p-se">
                        <div className="dc">
                            <h3>Change password</h3>
                            <form className="fm" id="f-pw" noValidate onSubmit={onPassword}>
                                <PlainPasswordField name="c" autoComplete="current-password" label="Current password" />
                                <PlainPasswordField name="p" autoComplete="new-password" label="New password" />
                                <label>
                                    Confirm new password
                                    <input name="q" type="password" autoComplete="new-password" />
                                    <small />
                                </label>
                                <p className="fe" role="alert">
                                    {passwordError}
                                </p>
                                <button className="btn p" type="submit">
                                    Update password
                                </button>
                            </form>
                        </div>
                        <div className="dc">
                            <h3>Two-step verification</h3>
                            <MfaSettings />
                        </div>
                        <div className="dc">
                            <h3>Active sessions</h3>
                            <div className="cl f">
                                <div>
                                    <b>This browser</b>
                                    <br />
                                    <span className="mu">Signed in here, active now</span>
                                </div>
                                <span className="tbn rc">Current</span>
                            </div>
                            <div style={{ marginTop: 14 }}>
                                <button
                                    type="button"
                                    className="btn"
                                    onClick={async () => {
                                        try {
                                            const response = await fetch('/api/auth/revoke-other-sessions', { method: 'POST' });
                                            toast(response.ok ? 'Other devices signed out.' : 'Could not sign out other devices.');
                                        } catch { toast('Could not connect. Please try again.'); }
                                    }}
                                >
                                    Sign out other devices
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className={`dp${panel === 'p-bi' ? ' on' : ''}`} id="p-bi">
                        <div className="dc">
                            <h3>Current plan</h3>
                            <div className="cl f">
                                <div>
                                    <b>{session.plan}</b>
                                    <br />
                                    <span className="mu">
                                        {session.callLimit} calls a month, pre-call briefs and summaries
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    className="btn p"
                                    disabled={checkoutLoading}
                                    onClick={() => void startProCheckout()}
                                >
                                    {checkoutLoading ? 'Please wait…' : 'Upgrade to Pro'}
                                </button>
                            </div>
                        </div>
                        <div className="dc">
                            <h3>Invoices</h3>
                            <p className="mu" style={{ margin: 0 }}>
                                No invoices yet. They’ll appear here after your first payment.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
