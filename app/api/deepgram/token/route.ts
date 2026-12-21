import { MEETING_ID_HEADER } from '@/lib/meeting-lifecycle';
import { providerAccess } from '@/lib/provider-access';
import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { corsHeadersForRequest } from '@/lib/cors';
import { issueDeepgramClientCredential } from '@/lib/deepgram-token-issue';
import { validateDeepgramEnvConfig } from '@/lib/deepgram-env-config';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
    const cors = corsHeadersForRequest(request);
    if (!cors) return new NextResponse(null, { status: 204 });
    return new NextResponse(null, { status: 204, headers: cors });
}

export async function POST(request: NextRequest) {
    const cors = corsHeadersForRequest(request);

    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json(
            { error: auth.error },
            { status: auth.status, headers: cors ?? undefined },
        );
    }

    const limited = await providerAccess(auth.email, 'speech', request.headers.get(MEETING_ID_HEADER));
    if (limited) return limited;
    const deepgramConfig = validateDeepgramEnvConfig();
    if (!deepgramConfig.ok) {
        return NextResponse.json(
            { error: 'Transcription service not configured (DEEPGRAM_API_KEY)' },
            { status: 503, headers: cors ?? undefined },
        );
    }
    const deepgramApiKey = process.env.DEEPGRAM_API_KEY!.trim();

    try {
        const issued = await issueDeepgramClientCredential(
            deepgramApiKey,
            `MeetSuite token for ${auth.email}`,
        );

        return NextResponse.json(
            {
                token: issued.token,
                expires_in: issued.expires_in,
                via: issued.via,
            },
            { headers: cors ?? undefined },
        );
    } catch (error: unknown) {
        console.error('[Deepgram Token Error]:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500, headers: cors ?? undefined },
        );
    }
}