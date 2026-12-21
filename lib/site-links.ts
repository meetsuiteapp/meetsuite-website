/**
 * Company links that only the owner knows (social profiles, careers, help centre).
 * Set them at build time; until then the anchor renders without an href (not clickable)
 * instead of pointing at a fake "#". NEXT_PUBLIC_* must be referenced literally to be inlined.
 */
function httpsUrl(value: string | undefined): string | undefined {
    const v = value?.trim();
    if (!v) return undefined;
    try { return new URL(v).protocol === 'https:' ? v : undefined; } catch { return undefined; }
}

export const SITE_LINKS = {
    linkedin: httpsUrl(process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN),
    x: httpsUrl(process.env.NEXT_PUBLIC_SOCIAL_X),
    youtube: httpsUrl(process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE),
    instagram: httpsUrl(process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM),
    careers: httpsUrl(process.env.NEXT_PUBLIC_CAREERS_URL),
    help: httpsUrl(process.env.NEXT_PUBLIC_HELP_URL) ?? '/#contact',
} as const;

/** Props for an external link: opens safely in a new tab when the URL exists, otherwise no href. */
export function externalLinkProps(href: string | undefined) {
    return href ? { href, target: '_blank', rel: 'noopener noreferrer' } : { 'aria-disabled': true as const };
}
