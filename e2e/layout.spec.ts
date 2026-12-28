import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Layout regression guard. The approved design is the original HTML in `figma design/`; the live site must keep
 * its header and footer geometry, and every content page must align to the same container. Run against a built
 * server:  MEETSUITE_WEB_ORIGIN=http://localhost:3000 npx playwright test e2e/layout.spec.ts
 */
const REFERENCE = pathToFileURL(path.resolve(__dirname, '..', 'figma design', 'MeetSuite - Every client call, prepared and followed up.html')).href;
const WIDTHS = [1440, 1280, 1100, 1024, 941, 390];
/**
 * Two deliberate differences from the reference, applied to it before comparing so everything else stays strict:
 * the mobile-only "Sign in" link no longer leaks into the desktop nav (it duplicated the header button), and on
 * small screens the trial button lives in the menu (`.mo.p`, tested separately) instead of the header.
 */
const INTENTIONAL_CHANGES = `
@media (min-width: 941px) { header .links > a.mo { display: none !important; } }
@media (max-width: 940px) { header .act .btn.p { display: none !important; } }`;
const NAV_ITEMS = 'header .links > a:not(.mo.p), header .links > .dd > a';

type Box = { x: number; y: number; width: number; height: number };
const round = (b: Box) => ({ x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) });

async function boxes(page: Page, selector: string): Promise<Box[]> {
    return page.locator(selector).evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
}

test.describe('header and footer match the approved design', () => {
    for (const width of WIDTHS) {
        test(`header geometry at ${width}px`, async ({ page, context }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/'); await page.waitForTimeout(400);
            const reference = await context.newPage();
            await reference.setViewportSize({ width, height: 900 });
            await reference.goto(REFERENCE); await reference.addStyleTag({ content: INTENTIONAL_CHANGES }); await reference.waitForTimeout(400);
            for (const selector of ['header', 'header .logo', NAV_ITEMS, 'header .act > *']) {
                const [live, ref] = [await boxes(page, selector), await boxes(reference, selector)];
                expect(live.length, `${selector} count`).toBe(ref.length);
                live.forEach((box, i) => {
                    const a = round(box), b = round(ref[i]);
                    for (const key of ['x', 'y', 'width', 'height'] as const) {
                        expect(Math.abs(a[key] - b[key]), `${selector}[${i}].${key} live=${a[key]} reference=${b[key]} at ${width}px`).toBeLessThanOrEqual(1);
                    }
                });
            }
            await reference.close();
        });
    }

    test('the trial button is in the menu on mobile and in the header on desktop', async ({ page }) => {
        const inMenu = page.locator('header .links > a.mo.p');
        const inHeader = page.locator('header .act .btn.p');
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        await expect(inHeader).toBeHidden();
        await page.locator('header .act button').last().click();
        await expect(inMenu).toBeVisible();
        await expect(inMenu).toHaveAttribute('href', '/signup');
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(inMenu).toBeHidden();
        await expect(inHeader).toBeVisible();
    });

    test('no header item wraps onto a second line on desktop widths', async ({ page }) => {
        for (const width of [1440, 1280, 1100]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/'); await page.waitForTimeout(300);
            for (const box of await boxes(page, `${NAV_ITEMS}, header .act .btn`)) {
                expect(box.height, `a header item is ${Math.round(box.height)}px tall at ${width}px (wrapped?)`).toBeLessThan(64);
            }
            expect((await boxes(page, 'header'))[0].height).toBeLessThanOrEqual(70);
        }
    });

    test('footer columns match the design', async ({ page, context }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        const reference = await context.newPage(); await reference.setViewportSize({ width: 1440, height: 900 });
        await reference.goto(REFERENCE); await page.goto('/');
        for (const selector of ['footer .fg > div > h5', 'footer .cp']) {
            const [live, ref] = [await boxes(page, selector), await boxes(reference, selector)];
            expect(live.length, selector).toBe(ref.length);
            live.forEach((box, i) => { expect(Math.abs(Math.round(box.x) - Math.round(ref[i].x)), `${selector}[${i}].x`).toBeLessThanOrEqual(1); });
        }
        await reference.close();
    });
});

test.describe('content pages share the site grid', () => {
    for (const route of ['/about', '/legal', '/download', '/blog']) {
        for (const width of [1440, 1024, 390]) {
            test(`${route} at ${width}px: aligned to header and footer, no horizontal overflow`, async ({ page }) => {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(route); await page.waitForTimeout(300);
                const logoLeft = (await boxes(page, 'header .logo'))[0].x;
                const titleLeft = (await boxes(page, 'main h1'))[0].x;
                const footerLeft = (await boxes(page, 'footer .w > *'))[0].x;
                expect(Math.abs(titleLeft - logoLeft), 'page title left edge vs logo').toBeLessThanOrEqual(1);
                expect(Math.abs(titleLeft - footerLeft), 'page title left edge vs footer').toBeLessThanOrEqual(1);
                expect(await page.evaluate(() => getComputedStyle(document.querySelector('main h1')!).textAlign), 'title alignment').toMatch(/^(left|start)$/);
                expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'horizontal overflow').toBe(true);
            });
        }
    }

    test('the home page does not overflow horizontally on small screens', async ({ page }) => {
        for (const width of [390, 768]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/'); await page.waitForTimeout(300);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `overflow at ${width}px`).toBe(true);
        }
    });
});

for (const width of [320, 390, 768, 1024, 1440]) {
    test(`homepage sections stay aligned and readable at ${width}px in both themes`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/');
        await page.evaluate(() => document.fonts.ready);
        for (const toggle of [false, true]) {
            if (toggle) {
                const before = await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor);
                await page.getByRole('button', { name: 'Toggle theme' }).click();
                await expect.poll(() => page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(before);
            }
            const grid = await page.locator('.hero > .w').boundingBox();
            for (const id of ['demo', 'features', 'tour', 'usecases', 'trust', 'pricing', 'faq', 'contact']) {
                const section = page.locator('main section#' + id);
                const heading = section.locator('h2').first();
                await heading.scrollIntoViewIfNeeded();
                await expect(heading).toBeVisible();
                const box = await section.locator(':scope > .w').boundingBox();
                expect(Math.abs(box!.x - grid!.x), id).toBeLessThanOrEqual(1);
                expect(Math.abs(box!.width - grid!.width), id).toBeLessThanOrEqual(1);
                expect(await section.evaluate(el => el.scrollWidth - el.clientWidth), id).toBeLessThanOrEqual(1);
            }
        }
    });
}

test.describe('download page', () => {
    test('is reachable from the Product menu, hero and footer, and never claims an installer that is not configured', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('.hero .note a', { hasText: 'Download the app' })).toBeVisible();
        await expect(page.locator('header .menu a[href="/download"]')).toHaveCount(1);
        await expect(page.locator('footer a[href="/download"]')).toHaveCount(1);
        await page.goto('/download');
        await expect(page.getByRole('heading', { level: 1, name: 'Download MeetSuite' })).toBeVisible();
        if (await page.getByTestId('download-windows').count() === 0) {
            await expect(page.getByTestId('download-unavailable')).toBeVisible();
        }
    });

    test('keeps the download page aligned with the Windows screenshot baselines', async ({ page }) => {
        for (const [width, height] of [[1440, 900], [390, 844]] as const) {
            await page.setViewportSize({ width, height });
            await page.goto('/download'); await page.waitForTimeout(600);
            await expect(page).toHaveScreenshot(`download-${width}.png`, { maxDiffPixelRatio: 0.01, animations: 'disabled' });
        }
    });
});
