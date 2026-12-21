import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/ai/call-artifact/route';
import { _resetRateLimitStoreForTests } from './rate-limit';
const mocks = vi.hoisted(() => ({ create: vi.fn(), auth: vi.fn() }));
vi.mock('@/lib/dev-api-auth', () => ({ authenticateDevApiRequest: mocks.auth }));
vi.mock('openai', () => ({ default: class { chat = { completions: { create: mocks.create } }; } }));
beforeEach(() => {
    _resetRateLimitStoreForTests();
    mocks.create.mockReset(); mocks.auth.mockReturnValue({ ok: true, email: 'fixture@example.invalid' });
    vi.stubEnv('REQUESTY_API_KEY', 'fixture-only');
});
afterEach(() => vi.unstubAllEnvs());
const request = (body: unknown) => new NextRequest('http://localhost/api/ai/call-artifact', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
it('rejects unauthenticated requests before calling a provider', async () => {
    mocks.auth.mockReturnValue({ ok: false, status: 401, error: 'Unauthorized' });
    expect((await POST(request({ transcript: 'Hello' }))).status).toBe(401);
    expect(mocks.create).not.toHaveBeenCalled();
});
it.each([{ transcript: 42 }, { transcript: '' }, { transcript: 'a'.repeat(24001) }, { transcript: 'hello', modelPreference: 'arbitrary-paid-model' }])('rejects malformed or unsupported input', async body => {
    expect((await POST(request(body))).status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
});
it('validates provider output and returns structured tasks without inventing empty fields', async () => {
    mocks.create.mockResolvedValue({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ decisions: [], risks: [], commitments: ['Send pricing'], tasks: ['Send pricing'], email: 'Thanks for the call.' }) } }] });
    const response = await POST(request({ transcript: 'I will send pricing.', modelPreference: 'Automatic (recommended)' }));
    expect(response.status).toBe(200);
    expect((await response.json()).artifact.tasks).toEqual([{ text: 'Send pricing', done: false }]);
});
it('does not expose provider errors or accept malformed model output', async () => {
    mocks.create.mockResolvedValue({ choices: [{ finish_reason: 'stop', message: { content: '{"email":42}' } }] });
    const response = await POST(request({ transcript: 'Hello' }));
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'Call analysis failed. Your transcript is still available; please retry.' });
});
it('accepts a complete JSON fence returned by a routed provider', async () => {
    mocks.create.mockResolvedValue({ choices: [{ finish_reason: 'stop', message: { content: '```json\n' + JSON.stringify({ decisions: [], risks: [], commitments: [], tasks: [], email: 'Thanks.' }) + '\n```' } }] });
    expect((await POST(request({ transcript: 'Thank you.' }))).status).toBe(200);
});
it.each(['length', 'content_filter', 'tool_calls'])('rejects incomplete or non-answer output: %s', async finish_reason => {
    mocks.create.mockResolvedValue({ choices: [{ finish_reason, message: { content: JSON.stringify({ decisions: [], risks: [], commitments: [], tasks: [], email: 'Partial' }) } }] });
    expect((await POST(request({ transcript: 'Hello' }))).status).toBe(502);
});
const artifactReply = (email = '') => ({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ decisions: ['d'], risks: [], commitments: [], tasks: [], email }) } }] });
const promptOf = () => mocks.create.mock.calls[0][0].messages[0].content as string;
it('analyses one part of a long call with a part-specific prompt', async () => {
    mocks.create.mockResolvedValue(artifactReply());
    expect((await POST(request({ transcript: 'a'.repeat(20000), mode: 'chunk', part: 2, parts: 3 }))).status).toBe(200);
    expect(promptOf()).toContain('part 2 of 3');
});
it('merges partial analyses with a larger input limit than a single transcript', async () => {
    mocks.create.mockResolvedValue(artifactReply('Thanks.'));
    const merged = await POST(request({ transcript: JSON.stringify([{ decisions: ['x'.repeat(50000)] }]), mode: 'merge' }));
    expect(merged.status).toBe(200);
    expect(promptOf()).toContain('Merge them');
    expect((await POST(request({ transcript: 'a'.repeat(90001), mode: 'merge' }))).status).toBe(400);
});
it.each([
    { transcript: 'hi', mode: 'chunk' }, { transcript: 'hi', mode: 'chunk', part: 0, parts: 2 }, { transcript: 'hi', mode: 'chunk', part: 3, parts: 2 },
    { transcript: 'hi', mode: 'chunk', part: 1, parts: 13 }, { transcript: 'hi', mode: 'weird' }, { transcript: 'a'.repeat(24001), mode: 'chunk', part: 1, parts: 2 },
])('rejects invalid chunk/merge requests without calling the provider', async body => {
    mocks.create.mockClear();
    expect((await POST(request(body))).status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
});
