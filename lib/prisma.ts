import { PrismaClient } from '@prisma/client';

/**
 * Tune the datasource URL for serverless + an external connection pooler (Neon PgBouncer).
 *
 * PgBouncer in transaction-pooling mode (what Neon's `-pooler` host uses) discards server-side
 * prepared statements between queries, which breaks Prisma unless it is told to stop using them.
 * In production, when the URL points at a pooled host, we add `pgbouncer=true` so Prisma issues
 * unnamed statements and stays correct under high concurrency. We deliberately do NOT pin
 * `connection_limit`: on Vercel fluid compute a single instance serves concurrent requests, so a
 * hard limit of 1 would serialize DB access; the pooler already fans connections out. Existing
 * params are preserved and never overridden, so an explicitly configured URL always wins.
 */
export function tuneDatabaseUrl(raw: string | undefined, isProd: boolean): string | undefined {
    if (!raw || !isProd) return raw;
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        return raw;
    }
    const pooled = url.hostname.includes('-pooler') || url.searchParams.get('pgbouncer') === 'true';
    if (!pooled) return raw;
    if (!url.searchParams.has('pgbouncer')) url.searchParams.set('pgbouncer', 'true');
    return url.toString();
}

const isProd = process.env.NODE_ENV === 'production';
const datasourceUrl = tuneDatabaseUrl(process.env.DATABASE_URL, isProd);

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

export const prisma =
    globalForPrisma.prisma ??
    new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);

if (!isProd) {
    globalForPrisma.prisma = prisma;
}
