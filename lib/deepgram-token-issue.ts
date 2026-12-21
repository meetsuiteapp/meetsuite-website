import { createClient as createDeepgramClient } from '@deepgram/sdk';

export const DEEPGRAM_TOKEN_TTL_SECONDS = 3600;

export type DeepgramClientCredential = {
    token: string;
    expires_in: number;
    via: 'auth_grant' | 'project_key';
};

export async function issueDeepgramClientCredential(
    deepgramApiKey: string,
    comment: string,
): Promise<DeepgramClientCredential> {
    if (process.env.DEEPGRAM_USE_AUTH_GRANT === '1') {
        return issueAuthGrantJwt(deepgramApiKey);
    }
  return issueScopedProjectKey(deepgramApiKey, comment);
}

async function issueAuthGrantJwt(deepgramApiKey: string): Promise<DeepgramClientCredential> {
    const response = await fetch('https://api.deepgram.com/v1/auth/grant', {
        method: 'POST',
        headers: {
            Authorization: `Token ${deepgramApiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ttl_seconds: DEEPGRAM_TOKEN_TTL_SECONDS }),
    });
    const payload = (await response.json().catch(() => null)) as {
        access_token?: string;
        expires_in?: number;
        err_msg?: string;
        error?: string;
    } | null;

    if (!response.ok || !payload?.access_token) {
        const detail = payload?.err_msg || payload?.error || response.statusText;
        throw new Error(`Deepgram auth grant failed: ${detail}`);
    }

    return {
        token: payload.access_token,
        expires_in: payload.expires_in ?? DEEPGRAM_TOKEN_TTL_SECONDS,
        via: 'auth_grant',
    };
}

async function issueScopedProjectKey(
    deepgramApiKey: string,
    comment: string,
): Promise<DeepgramClientCredential> {
    const deepgram = createDeepgramClient(deepgramApiKey);
    const { result: projectId, error: projectError } = await deepgram.manage.getProjects();

    if (projectError || !projectId?.projects?.[0]?.project_id) {
        throw new Error(projectError?.message || 'Failed to resolve Deepgram project');
    }

    const { result: keyResult, error: keyError } = await deepgram.manage.createProjectKey(
        projectId.projects[0].project_id,
        {
            comment,
            scopes: ['usage:write'],
            time_to_live_in_seconds: DEEPGRAM_TOKEN_TTL_SECONDS,
        },
    );

    if (keyError || !keyResult?.key) {
        throw new Error(keyError?.message || 'Failed to create Deepgram project key');
    }

    return {
        token: keyResult.key,
        expires_in: DEEPGRAM_TOKEN_TTL_SECONDS,
        via: 'project_key',
    };
}