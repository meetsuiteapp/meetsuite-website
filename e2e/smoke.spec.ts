import { expect, test } from '@playwright/test';

test.describe('MeetSuite marketing site smoke', () => {
    test('home page loads', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Sign in' }).first()).toBeVisible();
    });

    test('login page and account redirect', async ({ page }) => {
        await page.goto('/login');
        await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

        const email = process.env.DEV_SEED_EMAIL;
        const password = process.env.DEV_SEED_PASSWORD;
        test.skip(!email || !password, 'Set DEV_SEED_EMAIL and DEV_SEED_PASSWORD in .env.local');

        await page.getByPlaceholder('you@company.com').fill(email!);
        await page.getByPlaceholder('Your password').fill(password!);
        await page.getByRole('button', { name: 'Sign in' }).click();

        await page.waitForURL('**/account', { timeout: 15_000 });
        await expect(page.getByRole('heading', { name: /Welcome,/ })).toBeVisible();
    });

    test('billing checkout returns not configured without Razorpay keys', async ({ page }) => {
        const email = process.env.DEV_SEED_EMAIL;
        const password = process.env.DEV_SEED_PASSWORD;
        test.skip(!email || !password, 'Set DEV_SEED_EMAIL and DEV_SEED_PASSWORD in .env.local');

        await page.goto('/login');
        await page.getByPlaceholder('you@company.com').fill(email!);
        await page.getByPlaceholder('Your password').fill(password!);
        await page.getByRole('button', { name: 'Sign in' }).click();
        await page.waitForURL('**/account', { timeout: 15_000 });

        const response = await page.request.post('/api/billing/checkout', {
            data: { plan: 'pro', interval: 'month' },
        });
        if (!process.env.RAZORPAY_KEY_ID) {
            expect(response.status()).toBe(503);
            const json = await response.json();
            expect(json.status).toBe('not_configured');
        }
    });

    test('about and legal routes', async ({ page }) => {
        await page.goto('/about');
        await expect(page.getByRole('heading', { name: 'About MeetSuite' })).toBeVisible();
        await page.goto('/legal');
        await expect(page.getByRole('main').getByRole('heading', { name: 'Legal', level: 1 })).toBeVisible();
    });
});