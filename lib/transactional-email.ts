import { getSiteUrl } from './site-url';
export function emailDeliveryConfigured(): boolean { return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim()); }
export async function sendAccountEmail(email: string, kind: 'verify' | 'reset', token: string): Promise<void> {
    if (!emailDeliveryConfigured()) throw new Error('Email delivery is unavailable.');
    const url = new URL(kind === 'verify' ? '/verify-email' : '/reset-password', getSiteUrl());
    url.searchParams.set('token', token);
    const subject = kind === 'verify' ? 'Verify your MeetSuite email' : 'Reset your MeetSuite password';
    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(15_000),
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.EMAIL_FROM!.trim(), to: [email], subject,
            text: `${subject}\n\n${url}\n\nThis link expires ${kind === 'verify' ? 'in 24 hours' : 'in one hour'}. If you did not request this, ignore this email.` }),
    });
    const data = await response.json().catch(() => null) as { id?: string } | null;
    if (!response.ok || !data?.id) throw new Error('Email delivery failed. Please try again.');
}
