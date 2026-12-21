import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';
import { DEFAULT_OG_IMAGE, getCanonicalUrl } from '@/lib/seo/constants';
import { PUBLIC_INDEXABLE_ROUTES } from '@/lib/seo/routes';
import { resolveRouteLastModified } from '@/lib/seo/sitemap-lastmod';

export default function sitemap(): MetadataRoute.Sitemap {
    const siteUrl = getSiteUrl();
    const buildTime = new Date();
    const defaultOgImage = getCanonicalUrl(DEFAULT_OG_IMAGE);

    return PUBLIC_INDEXABLE_ROUTES.map((route) => ({
        url: route.path === '/' ? siteUrl : `${siteUrl}${route.path}`,
        lastModified: resolveRouteLastModified(route.path) ?? buildTime,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        images: [defaultOgImage],
    }));
}