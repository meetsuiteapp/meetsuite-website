import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { issueDeepgramClientCredential } from './deepgram-token-issue';

const manage = vi.hoisted(() => ({
    getProjects: vi.fn(),
    createProjectKey: vi.fn(),
}));

vi.mock('@deepgram/sdk', () => ({
    createClient: () => ({
        manage: {
            getProjects: manage.getProjects,
            createProjectKey: manage.createProjectKey,
        },
    }),
}));

describe('issueDeepgramClientCredential', () => {
    beforeEach(() => {
        manage.getProjects.mockReset();
        manage.createProjectKey.mockReset();
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({ access_token: 'eyJfixture', expires_in: 3600 }),
            }),
        );
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
    });

    it('uses auth grant when DEEPGRAM_USE_AUTH_GRANT=1', async () => {
        vi.stubEnv('DEEPGRAM_USE_AUTH_GRANT', '1');
        const cred = await issueDeepgramClientCredential('dg-key', 'test');
        expect(cred.via).toBe('auth_grant');
        expect(cred.token).toBe('eyJfixture');
        expect(manage.getProjects).not.toHaveBeenCalled();
    });

    it('uses project key by default', async () => {
        manage.getProjects.mockResolvedValue({
            result: { projects: [{ project_id: 'proj-1' }] },
            error: null,
        });
        manage.createProjectKey.mockResolvedValue({
            result: { key: 'temp-key' },
            error: null,
        });
        const cred = await issueDeepgramClientCredential('dg-key', 'test user');
        expect(cred.via).toBe('project_key');
        expect(cred.token).toBe('temp-key');
        expect(manage.createProjectKey).toHaveBeenCalled();
    });
});