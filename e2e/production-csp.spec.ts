import { expect, test } from '@playwright/test';

test.describe('production script policy', () => {
    test.skip(process.env.MEETSUITE_CHECK_CSP !== '1', 'Requires a production build');
    for (const path of ['/', '/login', '/signup', '/forgot-password', '/reset-password', '/verify-email', '/about', '/blog', '/legal', '/download']) {
        test(path + ' loads with a fresh script nonce and no policy violations', async ({ page, request }) => {
            const violations: string[] = [];
            page.on('console', message => {
                if (/content security policy/i.test(message.text())) violations.push(message.text().slice(0, 180));
            });
            const response = await page.goto(path);
            expect(response?.status()).toBe(200);
            const policy = response!.headers()['content-security-policy'];
            const nonce = policy?.match(/'nonce-([^']+)'/)?.[1];
            expect(nonce).toBeTruthy();
            expect(policy).toContain("frame-ancestors 'none'");
            expect(policy).toContain("script-src-attr 'none'");
            if (['/login', '/signup', '/forgot-password'].includes(path)) {
                await expect(page.locator('input:visible').first()).toBeEditable();
            } else {
                await expect(page.locator('body')).toBeVisible();
            }
            expect(await page.locator('script[type="application/ld+json"]').first().evaluate(el => (el as HTMLScriptElement).nonce)).toBe(nonce);
            const second = await request.get(path);
            expect(second.headers()['content-security-policy']).toContain("'nonce-");
            expect(second.headers()['content-security-policy']).not.toContain(nonce!);
            expect(violations).toEqual([]);
        });
    }
});
