import path from 'path';
import { defineConfig } from 'vitest/config';

/** Real-database tests. Run through `npm run test:integration` at the repo root (it prepares a throwaway database). */
export default defineConfig({
    resolve: { alias: { '@': path.resolve(__dirname, '.') } },
    test: {
        include: ['tests/integration/**/*.test.ts'],
        environment: 'node',
        testTimeout: 30_000,
        hookTimeout: 30_000,
        fileParallelism: false,
    },
});
