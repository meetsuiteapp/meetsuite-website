import { NextRequest, NextResponse } from 'next/server';
import { validateProfileName } from '@/lib/auth-form-validation';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { prisma } from '@/lib/prisma';

export async function PATCH(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    let body: { name?: string; timezone?: string };
    try {
        body = (await request.json()) as { name?: string; timezone?: string };
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const name = body.name?.trim() ?? '';
    const timezone = body.timezone?.trim();

    const nameError = validateProfileName(name);
    if (nameError) {
        return NextResponse.json({ error: nameError }, { status: 400 });
    }

    try {
        const user = await prisma.user.update({
            where: { email: auth.email },
            data: {
                name,
                ...(timezone ? { timezone } : {}),
            },
            select: { email: true, name: true, timezone: true },
        });
        return NextResponse.json({ success: true, ...user });
    } catch {
        return NextResponse.json({ error: 'Could not save profile.' }, { status: 503 });
    }
}