import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';
import { aiTrainingCrawlerRobotsRules } from '@/lib/seo/robots-ai-crawlers';
import { DISALLOWED_CRAWL_PATHS } from '@/lib/seo/routes';

export default function robots(): MetadataRoute.Robots {
    const siteUrl = getSiteUrl();
    const disallow = [...DISALLOWED_CRAWL_PATHS];

    return {
        rules: [
            { userAgent: '*', allow: '/', disallow },
            { userAgent: 'Googlebot', allow: '/', disallow },
            { userAgent: 'Bingbot', allow: '/', disallow },
            ...aiTrainingCrawlerRobotsRules(disallow),
        ],
        sitemap: `${siteUrl}/sitemap.xml`,
    };
}