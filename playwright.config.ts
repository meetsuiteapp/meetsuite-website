import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(__dirname, '.env.local') });

const port = process.env.MEETSUITE_WEB_PORT ?? process.env.PORT ?? '3000';
const baseURL = process.env.MEETSUITE_WEB_ORIGIN ?? `http://localhost:${port}`;

export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: [['list']],
    use: {
        baseURL,
        trace: 'on-first-retry',
    },
    // Set PLAYWRIGHT_CHANNEL=msedge (or chrome) to use an installed browser instead of downloading Playwright's Chromium.
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) } }],
    webServer: {
        command: 'npm run dev',
        url: `${baseURL}/api/health`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
});