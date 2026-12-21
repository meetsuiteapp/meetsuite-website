import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/ai/translate/route';
const mocks = vi.hoisted(() => ({ create: vi.fn(), auth: vi.fn() }));
vi.mock('@/lib/dev-api-auth', () => ({ authenticateDevApiRequest: mocks.auth }));
vi.mock('openai', () => ({ default: class { chat = { completions: { create: mocks.create } }; } }));
beforeEach(() => { mocks.create.mockReset(); mocks.auth.mockReturnValue({ ok: true }); vi.stubEnv('REQUESTY_API_KEY', 'fixture'); });
afterEach(() => vi.unstubAllEnvs());
const request = (body: unknown) => new NextRequest('http://localhost/api/ai/translate', { method: 'POST', body: JSON.stringify(body) });
it('rejects unauthorized translation before provider access', async () => {
    mocks.auth.mockReturnValue({ ok: false, status: 401, error: 'Unauthorized' });
    expect((await POST(request({ text: 'Hello', language: 'Spanish' }))).status).toBe(401);
    expect(mocks.create).not.toHaveBeenCalled();
});
it.each([{ text: '', language: 'Spanish' }, { text: 'a'.repeat(8001), language: 'English' }, { text: 'Hello', language: 'arbitrary instruction' }, { text: 'Hi', language: 'English', modelPreference: 'unbounded-model' }])('rejects invalid input', async body => {
    expect((await POST(request(body))).status).toBe(400); expect(mocks.create).not.toHaveBeenCalled();
});
it('returns actual provider text in the saved language', async () => {
    mocks.create.mockResolvedValue({ choices: [{ message: { content: 'Hola' }, finish_reason: 'stop' }] });
    const response = await POST(request({ text: 'Hello', language: 'Spanish' }));
    expect(await response.json()).toEqual({ ok: true, text: 'Hola' });
    expect(mocks.create.mock.calls[0][0].messages[0].content).toContain('Spanish');
});
it('accepts worldwide answer languages including Hindi-English', async () => {
    mocks.create.mockResolvedValue({ choices: [{ message: { content: 'Bonjour' }, finish_reason: 'stop' }] });
    const response = await POST(request({ text: 'Hello', language: 'French' }));
    expect(response.status).toBe(200);
    mocks.create.mockResolvedValue({ choices: [{ message: { content: 'नमस्ते' }, finish_reason: 'stop' }] });
    expect((await POST(request({ text: 'Hello', language: 'Hindi-English' }))).status).toBe(200);
    expect((await POST(request({ text: 'Hello', language: 'Multilingual (recommended)' }))).status).toBe(400);
});
it('rejects truncated output instead of displaying a false success', async () => {
    mocks.create.mockResolvedValue({ choices: [{ message: { content: 'partial' }, finish_reason: 'length' }] });
    expect((await POST(request({ text: 'Hello', language: 'English' }))).status).toBe(502);
});
