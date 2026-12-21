import { getSiteUrl } from '@/lib/site-url';

export const SITE_NAME = 'MeetSuite';
export const DEFAULT_LOCALE = 'en';
export const DEFAULT_OG_LOCALE = 'en_US';
export const DEFAULT_OG_IMAGE = '/icon.png';
export const ORGANIZATION_LOGO_PATH = '/icon.png';
export const APP_ICON_PATH = '/icon.png';
export const SITE_DEFAULT_TITLE = 'Every client call, prepared and followed up';
export const SITE_DESCRIPTION =
    'MeetSuite prepares you before client calls, keeps talking points and commitments in front of you during them, and drafts the follow-up afterwards.';

export function getCanonicalUrl(path = '/'): string {
    const normalizedPath = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
    return `${getSiteUrl()}${normalizedPath}`;
}

export function schemaOrganizationId(): string {
    return `${getCanonicalUrl()}/#organization`;
}

export function schemaWebsiteId(): string {
    return `${getCanonicalUrl()}/#website`;
}