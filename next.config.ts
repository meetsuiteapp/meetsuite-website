import fs from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

/**
 * Baseline response headers for every route. A script-restricting Content-Security-Policy is intentionally not
 * set here: it needs a nonce/hash pass over Vercel Analytics and the video modal so it cannot break the site.
 */
const securityHeaders = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self)' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
    { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
    ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
];

const nextConfig: NextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    transpilePackages: ['@business-suite/contracts', '@business-suite/speech-policy'],
    // Inside the Business Suite monorepo the npm workspace hoists dependencies to the repo root, so Turbopack must
    // resolve from there. As a standalone repo (e.g. on Vercel) the project folder itself is the root.
    turbopack: { root: fs.existsSync(path.join(__dirname, '..', 'turbo.json')) ? path.join(__dirname, '..') : __dirname },
    async headers() {
        return [{ source: '/:path*', headers: securityHeaders }];
    },
};

export default nextConfig;
