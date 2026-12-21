export type OAuthProvider = 'google' | 'microsoft';

const PROVIDER_LABEL: Record<OAuthProvider, string> = {
    google: 'Google',
    microsoft: 'Microsoft',
};

const ENV_KEYS: Record<OAuthProvider, { clientId: string; clientSecret: string }> = {
    google: { clientId: 'GOOGLE_CLIENT_ID', clientSecret: 'GOOGLE_CLIENT_SECRET' },
    microsoft: { clientId: 'MICROSOFT_CLIENT_ID', clientSecret: 'MICROSOFT_CLIENT_SECRET' },
};

export function parseOAuthProvider(value: string): OAuthProvider | null {
    if (value === 'google' || value === 'microsoft') return value;
    return null;
}

export function oauthProviderLabel(provider: OAuthProvider): string {
    return PROVIDER_LABEL[provider];
}

export function oauthConfigured(provider: OAuthProvider): boolean {
    const keys = ENV_KEYS[provider];
    return Boolean(process.env[keys.clientId]?.trim() && process.env[keys.clientSecret]?.trim());
}

export function oauthNotConfiguredMessage(provider: OAuthProvider): string {
    const keys = ENV_KEYS[provider];
    return `${oauthProviderLabel(provider)} sign-in is not configured. Set ${keys.clientId} and ${keys.clientSecret} in .env.local.`;
}