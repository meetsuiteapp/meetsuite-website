import { MEETING_ID_HEADER } from '@/lib/meeting-lifecycle';
import { providerAccess } from '@/lib/provider-access';
import { resolveTextModelForMode } from '@/lib/model-preference';
import { buildCachedSolveMessages } from '@/lib/requesty-prompt-cache';
import { AnswerPolicyStream, type AnswerUpdate, type SpeechMode } from '@business-suite/speech-policy';
import { withModelFallback } from '@/lib/model-fallback';
import OpenAI from 'openai';
import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import {
    BUSINESS_GLANCE_SYSTEM,
    BUSINESS_EXPLAIN_SYSTEM,
    BUSINESS_SPEAK_SYSTEM,
} from '@/lib/business-solve-prompts';
import { corsHeadersForRequest } from '@/lib/cors';
import {
    buildVisionUserMessages,
    resolveVisionFallbackModel,
    resolveVisionModel,
} from '@/lib/solve-stream-vision';
import { isPromptCacheUnsupportedError, mapSolveStreamProviderError } from '@/lib/solve-stream-errors';

export const dynamic = 'force-dynamic';

const MAX_QUESTION_CHARS = 8_000;
const MAX_CONTEXT_CHARS = 32_000;

function systemPromptForMode(mode: SpeechMode): string {
    return mode === 'explain' ? BUSINESS_EXPLAIN_SYSTEM : mode === 'speak' ? BUSINESS_SPEAK_SYSTEM : BUSINESS_GLANCE_SYSTEM;
}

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

    const limited = await providerAccess(auth.email, 'answer', request.headers.get(MEETING_ID_HEADER));
    if (limited) return limited;
    const requestyKey = process.env.REQUESTY_API_KEY?.trim();
    if (!requestyKey) {
        return NextResponse.json(
            { error: 'AI proxy not configured (REQUESTY_API_KEY)' },
            { status: 503, headers: cors ?? undefined },
        );
    }

    let body: {
        question?: string;
        context?: string;
        mode?: SpeechMode;
        model?: string;
        modelPreference?: string;
        /** Raw base64 JPEG — server-side only; never log. */
        imageBase64?: string;
        imageMimeType?: 'image/jpeg' | 'image/png';
    };
    try {
        body = (await request.json()) as typeof body;
    } catch {
        return NextResponse.json(
            { error: 'Invalid JSON body' },
            { status: 400, headers: cors ?? undefined },
        );
    }

    if (!body || typeof body !== 'object' || typeof body.question !== 'string' ||
        (body.context !== undefined && typeof body.context !== 'string') ||
        (body.model !== undefined && typeof body.model !== 'string')) return NextResponse.json({ error: 'Invalid request fields' }, { status: 400 });
    const question = body.question.trim();
    if (!question) {
        return NextResponse.json(
            { error: 'Question is required' },
            { status: 400, headers: cors ?? undefined },
        );
    }
    if (question.length > MAX_QUESTION_CHARS) {
        return NextResponse.json(
            { error: 'Question is too long' },
            { status: 400, headers: cors ?? undefined },
        );
    }

    const mode: SpeechMode =
        body.mode === 'speak' || body.mode === 'explain' ? body.mode : 'glance';
    const context = (body.context ?? '').slice(0, MAX_CONTEXT_CHARS).trim();
    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const imageMimeType =
        body.imageMimeType === 'image/png' ? ('image/png' as const) : ('image/jpeg' as const);
    const wantsVision = imageBase64.length > 0;

    const visionModel = wantsVision ? resolveVisionModel(body.model) : null;

    let model: string;
    try {
        model = wantsVision
            ? visionModel!
            : resolveTextModelForMode(body.modelPreference, mode);
    }
    catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Model unavailable' }, { status: 400 }); }

    const baseUrl = process.env.REQUESTY_BASE_URL?.trim() || 'https://router.requesty.ai/v1';
    const requesty = new OpenAI({
        apiKey: requestyKey,
        baseURL: baseUrl,
        timeout: 45000,
        maxRetries: 1,
    });

    const userContent =
        mode === 'explain'
            ? context
                ? `Context:\n${context}\n\nUser question (typed in chat during the call):\n${question}`
                : `User question (typed in chat during the call):\n${question}`
            : context
              ? `Context:\n${context}\n\nCaller / prospect question (from live transcript):\n${question}`
              : `Caller / prospect question (from live transcript):\n${question}`;

    const userMessages = wantsVision
        ? buildVisionUserMessages(
              `The user captured their screen. Describe what matters for the live call and suggest what to say next.\n\n${question}`,
              context,
              imageBase64,
              imageMimeType,
          )
        : [{ role: 'user' as const, content: userContent }];

    try {
        type StreamMessages = Parameters<typeof requesty.chat.completions.create>[0]['messages'];

        let streamMessages: StreamMessages = wantsVision
            ? [{ role: 'system' as const, content: systemPromptForMode(mode) }, ...userMessages]
            : buildCachedSolveMessages(model, systemPromptForMode(mode), userContent);

        const createStream = (modelId: string, msgs: StreamMessages) =>
            requesty.chat.completions.create(
                {
                    model: modelId,
                    messages: msgs,
                    stream: true,
                    max_tokens: 512,
                },
                { signal: request.signal },
            );

        let stream: Awaited<ReturnType<typeof createStream>>;
        let streamModel = model;
        try {
            stream = wantsVision
                ? await createStream(streamModel, streamMessages)
                : await withModelFallback(streamModel, (modelId) =>
                      createStream(
                          modelId,
                          modelId === model
                              ? streamMessages
                              : buildCachedSolveMessages(modelId, systemPromptForMode(mode), userContent),
                      ),
                  );
        } catch (primaryError) {
            if (!wantsVision && isPromptCacheUnsupportedError(primaryError)) {
                console.warn(
                    `[AI Stream] Prompt cache rejected for ${streamModel}, retrying without cache breakpoints`,
                );
                streamMessages = buildCachedSolveMessages(
                    streamModel,
                    systemPromptForMode(mode),
                    userContent,
                    { disableCache: true },
                );
                stream = await createStream(streamModel, streamMessages);
            } else if (wantsVision) {
                const fallback = resolveVisionFallbackModel();
                if (fallback === streamModel) {
                    throw primaryError;
                }
                console.warn(
                    `[AI Stream] Vision primary (${streamModel}) failed, falling back to ${fallback}:`,
                    primaryError instanceof Error ? primaryError.message : primaryError,
                );
                streamModel = fallback;
                stream = await createStream(streamModel, streamMessages);
            } else {
                throw primaryError;
            }
        }

        const encoder = new TextEncoder();
        const policy = new AnswerPolicyStream(mode);

        let cancelled = false;
        const abortUpstream = () => {
            const maybe = stream as { controller?: { abort?: () => void } };
            maybe.controller?.abort?.();
        };

        const readableStream = new ReadableStream({
            cancel() {
                cancelled = true;
                abortUpstream();
            },
            async start(controller) {
                const send = (update: AnswerUpdate | null) => {
                    if (!update) return;
                    const { content, replace } = update;
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify(replace ? { content, replace } : { content })}\n\n`));
                };
                try {
                    let truncated = false;
                    for await (const chunk of stream) {
                        if (cancelled) return;
                        const choice = chunk.choices?.[0];
                        if (choice?.finish_reason === 'length') truncated = true;
                        send(policy.push(choice?.delta?.content ?? ''));
                        if (policy.done) {
                            abortUpstream();
                            break;
                        }
                    }
                    if (cancelled) return;
                    send(policy.finish(truncated));
                    controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
                    controller.close();
                } catch {
                    const message = 'Response interrupted. Please try again.';
                    if (cancelled) return;
                    console.error('[AI Stream] Stream interrupted');
                    controller.enqueue(
                        encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`),
                    );
                    controller.close();
                }
            },
        });

        const headers: Record<string, string> = {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            'X-Accel-Buffering': 'no',
            Connection: 'keep-alive',
        };
        if (cors) {
            Object.assign(headers, cors);
        }

        return new Response(readableStream, { headers });
    } catch (err) {
        const mapped = mapSolveStreamProviderError(err);
        console.error('[AI Stream Error]', err instanceof Error ? err.message : err);
        return NextResponse.json(
            { error: mapped.message },
            { status: mapped.status, headers: cors ?? undefined },
        );
    }
}
