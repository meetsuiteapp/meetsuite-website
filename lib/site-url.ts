const LOCAL_DEV_SITE_URL = 'http://localhost:3000';

function normalizeSiteOrigin(raw: string): string {
    return raw.trim().replace(/\/+$/, '');
}

/** Vercel exposes its hosts without a scheme (e.g. my-site.vercel.app). */
function fromVercelHost(host: string | undefined): string | null {
    const value = host?.trim();
    return value ? `https://${value.replace(/^https?:\/\//, '')}` : null;
}

/**
 * The public origin of this website. No domain is ever guessed:
 *   1. NEXT_PUBLIC_SITE_URL (set this to your real domain)
 *   2. MEETSUITE_PROD_WEB_ORIGIN
 *   3. Vercel's production host, then the deployment host (so an unconfigured deploy points at itself)
 *   4. localhost for local development and local builds
 */
export function getSiteUrl(): string {
    const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.MEETSUITE_PROD_WEB_ORIGIN?.trim();
    if (configured) return normalizeSiteOrigin(configured);
    return normalizeSiteOrigin(
        fromVercelHost(process.env.VERCEL_PROJECT_PRODUCTION_URL) ?? fromVercelHost(process.env.VERCEL_URL) ?? LOCAL_DEV_SITE_URL,
    );
}
