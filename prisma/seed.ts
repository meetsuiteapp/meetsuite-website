import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

const prisma = new PrismaClient();

async function main() {
    const email = process.env.DEV_SEED_EMAIL?.trim().toLowerCase();
    const password = process.env.DEV_SEED_PASSWORD;

    if (!email || !password) {
        console.warn(
            '[seed] Skipped: set DEV_SEED_EMAIL and DEV_SEED_PASSWORD in MeetSuite Website/.env.local (gitignored).',
        );
        return;
    }

    const bcryptCost = Number(process.env.AUTH_BCRYPT_COST || 12);
    const passwordHash = await bcrypt.hash(password, bcryptCost);

    await prisma.user.upsert({
        where: { email },
        create: {
            email,
            passwordHash,
            name: email.split('@')[0],
            emailVerifiedAt: new Date(),
            status: 'active',
        },
        update: {
            passwordHash,
            name: email.split('@')[0],
            emailVerifiedAt: new Date(),
            status: 'active',
        },
    });

    console.log(`[seed] Dev user ready for ${email} (email verified, status=active)`);
}

main()
    .catch((err) => {
        console.error('[seed] Failed:', err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });