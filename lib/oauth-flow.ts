import { createHash, randomBytes } from 'node:crypto';
import { SignJWT, jwtVerify, createRemoteJWKSet, decodeJwt } from 'jose';
import { getAuthConfig } from './auth-config';
import { getSiteUrl } from './site-url';
import type { OAuthProvider } from './oauth-providers';

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const microsoftKeys = createRemoteJWKSet(new URL('https://login.microsoftonline.com/common/discovery/v2.0/keys'));
const random = () => randomBytes(32).toString('base64url');
const key = () => new TextEncoder().encode(getAuthConfig().secret);
export function providerConfig(provider: OAuthProvider) {
    const prefix = provider.toUpperCase();
    return { clientId: process.env[`${prefix}_CLIENT_ID`]!.trim(), clientSecret: process.env[`${prefix}_CLIENT_SECRET`]!.trim(),
        authorize: provider === 'google' ? 'https://accounts.google.com/o/oauth2/v2/auth' : 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
        token: provider === 'google' ? 'https://oauth2.googleapis.com/token' : 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
        redirect: new URL(`/api/auth/oauth/${provider}/callback`, getSiteUrl()).toString() };
}
export async function beginOAuth(provider: OAuthProvider, next: string) {
    const cfg = providerConfig(provider), state = random(), nonce = random(), verifier = random();
    const cookie = await new SignJWT({ provider, state, nonce, verifier, next }).setProtectedHeader({ alg: 'HS256' }).setAudience('meetsuite-oauth').setIssuedAt().setExpirationTime('10m').sign(key());
    const url = new URL(cfg.authorize);
    url.search = new URLSearchParams({ client_id: cfg.clientId, redirect_uri: cfg.redirect, response_type: 'code', scope: 'openid email profile', state, nonce, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' }).toString();
    return { cookie, url: url.toString() };
}
export async function completeOAuth(provider: OAuthProvider, cookie: string, state: string, code: string) {
    const { payload: flow } = await jwtVerify(cookie, key(), { algorithms: ['HS256'], audience: 'meetsuite-oauth' });
    if (flow.provider !== provider || flow.state !== state || typeof flow.verifier !== 'string') throw new Error('Invalid OAuth state');
    const cfg = providerConfig(provider);
    const response = await fetch(cfg.token, { method: 'POST', signal: AbortSignal.timeout(15_000), headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', code, client_id: cfg.clientId, client_secret: cfg.clientSecret, redirect_uri: cfg.redirect, code_verifier: flow.verifier }) });
    const tokens = await response.json() as { id_token?: string };
    if (!response.ok || !tokens.id_token) throw new Error('Token exchange failed');
    let issuer: string | string[] = ['https://accounts.google.com', 'accounts.google.com'];
    if (provider === 'microsoft') {
        const tenant = decodeJwt(tokens.id_token).tid;
        if (typeof tenant !== 'string' || !/^[a-f0-9-]{36}$/i.test(tenant)) throw new Error('Invalid tenant');
        issuer = `https://login.microsoftonline.com/${tenant}/v2.0`;
    }
    const { payload } = await jwtVerify(tokens.id_token, provider === 'google' ? googleKeys : microsoftKeys, { algorithms: ['RS256'], audience: cfg.clientId, issuer });
    if (payload.nonce !== flow.nonce || typeof payload.sub !== 'string' || typeof payload.email !== 'string' || !/^\S+@\S+\.\S+$/.test(payload.email)) throw new Error('Provider did not supply a valid identity');
    return { subject: payload.sub, email: payload.email.toLowerCase(), name: typeof payload.name === 'string' ? payload.name.slice(0, 100) : null,
        verified: payload.email_verified === true, next: typeof flow.next === 'string' && flow.next.startsWith('/desktop-callback?') ? flow.next : '/account' };
}
