import { NextResponse } from 'next/server';
export async function GET() {
    const raw = process.env.MEETSUITE_WINDOWS_DOWNLOAD_URL?.trim();
    if (raw) {
        try { const url = new URL(raw); if (url.protocol === 'https:') return NextResponse.redirect(url); } catch { /* unavailable */ }
    }
    return NextResponse.json({ error: 'The Windows installer is not published yet.' }, { status: 503 });
}
