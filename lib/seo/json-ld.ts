import {
    DEFAULT_OG_IMAGE,
    getCanonicalUrl,
    ORGANIZATION_LOGO_PATH,
    schemaOrganizationId,
    schemaWebsiteId,
    SITE_DESCRIPTION,
    SITE_NAME,
} from './constants';

type JsonLd = Record<string, unknown>;

export function organizationJsonLd(): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': schemaOrganizationId(),
        name: SITE_NAME,
        url: getCanonicalUrl(),
        logo: getCanonicalUrl(ORGANIZATION_LOGO_PATH),
        description: SITE_DESCRIPTION,
    };
}

export function websiteJsonLd(): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': schemaWebsiteId(),
        name: SITE_NAME,
        url: getCanonicalUrl(),
        publisher: { '@id': schemaOrganizationId() },
        inLanguage: 'en',
    };
}

export function softwareApplicationJsonLd(): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: SITE_NAME,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Windows 10, Windows 11, macOS',
        description: SITE_DESCRIPTION,
        image: getCanonicalUrl(DEFAULT_OG_IMAGE),
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
            description: 'Free tier available; see marketing pricing for paid plans.',
        },
    };
}

export function siteJsonLdGraph(): JsonLd[] {
    return [organizationJsonLd(), websiteJsonLd(), softwareApplicationJsonLd()];
}