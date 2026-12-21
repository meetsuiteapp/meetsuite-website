import type { OAuthProvider } from '@/lib/oauth-providers';

type OAuthApiResponse = {
    error?: string;
    message?: string;
    url?: string;
};

export async function startOAuthSignIn(
    provider: OAuthProvider,
    onMessage: (message: string) => void,
): Promise<void> {
    try {
        const params = new URLSearchParams(location.search);
        const next = params.get('desktop') === 'true' ? '/desktop-callback?' + params.toString() : '/account';
        const response = await fetch(`/api/auth/oauth/${provider}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ next }) });
        const json = (await response.json().catch(() => ({}))) as OAuthApiResponse;
        if (response.ok && json.url) { location.assign(json.url); return; }
        onMessage(json.error ?? json.message ?? 'Sign-in provider is unavailable.');
    } catch { onMessage('Could not connect. Please try again.'); }
}
