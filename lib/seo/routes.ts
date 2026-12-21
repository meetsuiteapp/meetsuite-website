export type PublicIndexableRoute = {
    path: string;
    changeFrequency: 'weekly' | 'monthly' | 'yearly';
    priority: number;
};

export const PUBLIC_INDEXABLE_ROUTES: readonly PublicIndexableRoute[] = [
    { path: '/', changeFrequency: 'weekly', priority: 1 },
    { path: '/download', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/about', changeFrequency: 'yearly', priority: 0.5 },
    { path: '/blog', changeFrequency: 'weekly', priority: 0.6 },
    { path: '/legal', changeFrequency: 'yearly', priority: 0.3 },
];

export const DISALLOWED_CRAWL_PATHS = [
    '/api/',
    '/account',
    '/desktop-callback',
    '/forgot-password',
    '/login',
    '/signup',
];