import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@/app/marketing/marketing-site.css';
import { MarketingIconSymbols } from '@/components/marketing/icon-symbols';
import { MarketingToastProvider } from '@/components/marketing/marketing-toast';
import { DeferredWebVitals } from '@/components/analytics/DeferredWebVitals';
import { SiteJsonLd } from '@/components/seo/SiteJsonLd';
import {
    APP_ICON_PATH,
    DEFAULT_LOCALE,
    DEFAULT_OG_IMAGE,
    DEFAULT_OG_LOCALE,
    getCanonicalUrl,
    ORGANIZATION_LOGO_PATH,
    SITE_DEFAULT_TITLE,
    SITE_DESCRIPTION,
    SITE_NAME,
} from '@/lib/seo/constants';
import { getSiteUrl } from '@/lib/site-url';

const inter = Inter({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700', '800'],
    display: 'swap',
});

export const metadata: Metadata = {
    metadataBase: new URL(getSiteUrl()),
    applicationName: SITE_NAME,
    title: {
        default: `${SITE_DEFAULT_TITLE} | ${SITE_NAME}`,
        template: `%s | ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    robots: { index: true, follow: true },
    formatDetection: { telephone: false, email: false, address: false },
    openGraph: {
        type: 'website',
        locale: DEFAULT_OG_LOCALE,
        alternateLocale: [DEFAULT_LOCALE],
        siteName: SITE_NAME,
        title: `${SITE_DEFAULT_TITLE} | ${SITE_NAME}`,
        description: SITE_DESCRIPTION,
        url: getCanonicalUrl(),
        images: [{ url: DEFAULT_OG_IMAGE, alt: SITE_NAME }],
    },
    twitter: {
        card: 'summary_large_image',
        title: `${SITE_DEFAULT_TITLE} | ${SITE_NAME}`,
        description: SITE_DESCRIPTION,
        images: [DEFAULT_OG_IMAGE],
    },
    icons: {
        icon: [{ url: APP_ICON_PATH, sizes: '512x512', type: 'image/png' }],
        apple: [{ url: ORGANIZATION_LOGO_PATH, sizes: '180x180', type: 'image/png' }],
    },
    alternates: {
        canonical: getCanonicalUrl(),
        languages: {
            [DEFAULT_LOCALE]: getCanonicalUrl(),
            'x-default': getCanonicalUrl(),
        },
    },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const nonce = (await headers()).get('x-nonce') ?? undefined;
    const vitalsOrigin = getSiteUrl().startsWith('http://localhost') ? null : (
        <>
            <link rel="dns-prefetch" href="https://vitals.vercel-insights.com" />
            <link rel="dns-prefetch" href="https://va.vercel-scripts.com" />
        </>
    );

    return (
        <html lang="en" className="js">
            <head>
                {vitalsOrigin}
                <SiteJsonLd nonce={nonce} />
            </head>
            <body className={inter.className}>
                <MarketingToastProvider>
                    <MarketingIconSymbols />
                    {children}
                </MarketingToastProvider>
                <DeferredWebVitals />
            </body>
        </html>
    );
}