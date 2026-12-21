import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        ok: true,
        service: 'meetsuite-web',
        phase: 'dev-auth',
        timestamp: new Date().toISOString(),
    });
}