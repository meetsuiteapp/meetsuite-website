/** Production site origin when `NEXT_PUBLIC_SITE_URL` is not set (non-dev). */
export const SITE_URL_FALLBACK = 'https://meetsuite.app';

const LOCAL_DEV_SITE_URL = 'http://localhost:3000';

function normalizeSiteOrigin(raw: string): string {
    return raw.replace(/\/+$/, '');
}

export function getSiteUrl(): string {
    const fromEnv =
        process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
        process.env.MEETSUITE_PROD_WEB_ORIGIN?.trim();
    if (fromEnv) {
        return normalizeSiteOrigin(fromEnv);
    }
    if (process.env.NODE_ENV === 'development') {
        return LOCAL_DEV_SITE_URL;
    }
    return SITE_URL_FALLBACK;
}