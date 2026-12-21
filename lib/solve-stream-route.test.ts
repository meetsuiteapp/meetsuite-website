import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/ai/solve-stream/route';
const mocks = vi.hoisted(() => ({ create: vi.fn(), auth: vi.fn() }));
vi.mock('@/lib/dev-api-auth', () => ({ authenticateDevApiRequest: mocks.auth }));
vi.mock('openai', () => ({ default: class { chat = { completions: { create: mocks.create } }; } }));
beforeEach(() => { mocks.create.mockReset(); mocks.auth.mockReturnValue({ ok: true }); vi.stubEnv('REQUESTY_API_KEY', 'fixture'); });
afterEach(() => vi.unstubAllEnvs());
const request = () => new NextRequest('http://localhost/api/ai/solve-stream', { method: 'POST', body: JSON.stringify({ question: 'What is next?', mode: 'speak' }) });
const delta = (content: string) => ({ choices: [{ delta: { content } }] });
function fixture() {
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const controller = new AbortController();
    controller.signal.addEventListener('abort', () => release());
    const stream = { controller, async *[Symbol.asyncIterator]() { yield delta('First'); await gate; if (!controller.signal.aborted) yield delta(' words.'); } };
    mocks.create.mockResolvedValue(stream);
    return { release, controller };
}
it('delivers the first delta before the provider finishes and disables intermediary buffering', async () => {
    const source = fixture();
    const response = await POST(request());
    expect(response.headers.get('Cache-Control')).toContain('no-transform');
    expect(response.headers.get('X-Accel-Buffering')).toBe('no');
    const reader = response.body!.getReader(), decoder = new TextDecoder();
    expect(decoder.decode((await reader.read()).value)).toContain('"content":"First"');
    expect(mocks.create.mock.calls[0][0].stream).toBe(true);
    source.release();
    let rest = ''; for (;;) { const result = await reader.read(); if (result.done) break; rest += decoder.decode(result.value); }
    expect(rest).toContain(' words.'); expect(rest).toContain('[DONE]');
});
it('cancels the upstream provider when the downstream reader leaves', async () => {
    const source = fixture(), response = await POST(request());
    const reader = response.body!.getReader(); await reader.read(); await reader.cancel();
    expect(source.controller.signal.aborted).toBe(true);
});
it('keeps partial output and sends a sanitized stream error without claiming completion', async () => {
    const controller = new AbortController();
    mocks.create.mockResolvedValue({ controller, async *[Symbol.asyncIterator]() { yield delta('Partial'); throw new Error('provider-secret'); } });
    const response = await POST(request()), body = await response.text();
    expect(body).toContain('Partial'); expect(body).toContain('Response interrupted');
    expect(body).not.toContain('provider-secret'); expect(body).not.toContain('[DONE]');
});
it('maps upstream provider failures to non-500 statuses', async () => {
    mocks.create.mockRejectedValue(new Error('429 rate limit'));
    const res = await POST(request());
    expect(res.status).toBe(429);
    const json = (await res.json()) as { error: string };
    expect(json.error).toContain('busy');
});

it('rejects unauthenticated callers before creating a provider stream', async () => {
    mocks.auth.mockReturnValue({ ok: false, status: 401, error: 'Unauthorized' });
    expect((await POST(request())).status).toBe(401); expect(mocks.create).not.toHaveBeenCalled();
});
it('omits cache_control for glance (openai) text streams', async () => {
    mocks.create.mockResolvedValue({
        controller: new AbortController(),
        async *[Symbol.asyncIterator]() {
            yield delta('Hi');
        },
    });
    await POST(
        new NextRequest('http://localhost/api/ai/solve-stream', {
            method: 'POST',
            body: JSON.stringify({ question: 'Timeline?', mode: 'glance' }),
        }),
    );
    const payload = JSON.stringify(mocks.create.mock.calls[0][0].messages);
    expect(payload).not.toContain('cache_control');
});

it('retries without cache when provider rejects prompt_cache_breakpoint', async () => {
    mocks.create
        .mockRejectedValueOnce(new Error('400 prompt_cache_breakpoint is not supported on this model'))
        .mockResolvedValue({
            controller: new AbortController(),
            async *[Symbol.asyncIterator]() {
                yield delta('Recovered');
            },
        });
  const response = await POST(request());
    expect(response.status).toBe(200);
    expect(mocks.create).toHaveBeenCalledTimes(2);
    const retryMessages = JSON.stringify(mocks.create.mock.calls[1][0].messages);
    expect(retryMessages).not.toContain('cache_control');
});

it('uses typed-chat user framing for explain mode', async () => {
    mocks.create.mockResolvedValue({ controller: new AbortController(), async *[Symbol.asyncIterator]() { yield delta('Hi'); } });
    await POST(
        new NextRequest('http://localhost/api/ai/solve-stream', {
            method: 'POST',
            body: JSON.stringify({ question: 'Summarize objections', mode: 'explain', context: 'Client: Acme' }),
        }),
    );
    const messages = mocks.create.mock.calls[0][0].messages;
    const user = messages.find((m: { role: string }) => m.role === 'user');
    expect(JSON.stringify(user.content)).toContain('User question (typed in chat during the call)');
    expect(JSON.stringify(user.content)).toContain('Summarize objections');
});
