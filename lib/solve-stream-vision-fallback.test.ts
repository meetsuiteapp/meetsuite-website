import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/ai/solve-stream/route';

const mocks = vi.hoisted(() => ({ create: vi.fn(), auth: vi.fn() }));
vi.mock('@/lib/dev-api-auth', () => ({ authenticateDevApiRequest: mocks.auth }));
vi.mock('openai', () => ({
    default: class {
        chat = { completions: { create: mocks.create } };
    },
}));

beforeEach(() => {
    mocks.create.mockReset();
    mocks.auth.mockReturnValue({ ok: true });
    vi.stubEnv('REQUESTY_API_KEY', 'fixture');
    delete process.env.REQUESTY_VISION_MODEL;
});

afterEach(() => vi.unstubAllEnvs());

const delta = (content: string) => ({ choices: [{ delta: { content } }] });

it('retries vision solve with opus fallback when primary model fails', async () => {
    const stream = {
        controller: new AbortController(),
        async *[Symbol.asyncIterator]() {
            yield delta('Seen pricing on screen.');
        },
    };
    mocks.create
        .mockRejectedValueOnce(new Error('primary-down'))
        .mockResolvedValueOnce(stream);

    const request = new NextRequest('http://localhost/api/ai/solve-stream', {
        method: 'POST',
        body: JSON.stringify({
            question: 'What is on screen?',
            mode: 'speak',
            imageBase64: 'QUJD',
        }),
    });

    const response = await POST(request);
    const body = await response.text();
    expect(mocks.create).toHaveBeenCalledTimes(2);
    expect(mocks.create.mock.calls[0][0].model).toBe('openai-responses/gpt-5.2-codex');
    expect(mocks.create.mock.calls[1][0].model).toBe('anthropic/claude-opus-4-7');
    expect(body).toContain('pricing on screen');
});