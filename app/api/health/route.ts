import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        ok: true,
        service: 'meetsuite-web',
        phase: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
        timestamp: new Date().toISOString(),
    });
}
