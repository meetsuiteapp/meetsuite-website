import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { corsHeadersForRequest } from '@/lib/cors';
import { loadRequestyPickerModels } from '@/lib/requesty-model-registry';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
    const cors = corsHeadersForRequest(request);
    if (!cors) return new NextResponse(null, { status: 204 });
    return new NextResponse(null, { status: 204, headers: cors });
}

export async function GET(request: NextRequest) {
    const cors = corsHeadersForRequest(request);
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json(
            { error: auth.error },
            { status: auth.status, headers: cors ?? undefined },
        );
    }

    const models = loadRequestyPickerModels().map((entry) => ({
        label: entry.label,
        kind: entry.kind,
        ...(entry.model ? { model: entry.model } : {}),
        ...(entry.supportsCaching !== undefined ? { supportsCaching: entry.supportsCaching } : {}),
        ...(entry.notes ? { notes: entry.notes } : {}),
    }));

    return NextResponse.json(
        { models, source: 'requesty_registry' },
        { headers: cors ?? undefined },
    );
}