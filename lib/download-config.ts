/**
 * What the public Download page may claim, read from environment variables so nothing is ever invented:
 * the page only offers an installer once MEETSUITE_WINDOWS_DOWNLOAD_URL (https) is set.
 */
export interface DownloadInfo {
    windows: {
        available: boolean;
        version: string | null;
        sha256: string | null;
        /** True only when the installer is code-signed (set MEETSUITE_INSTALLER_SIGNED=1). Controls the SmartScreen note. */
        signed: boolean;
    };
}

function isHttps(value: string | undefined): boolean {
    try { return new URL(value?.trim() ?? '').protocol === 'https:'; } catch { return false; }
}

export function getDownloadInfo(env: Record<string, string | undefined> = process.env): DownloadInfo {
    const version = env.MEETSUITE_DESKTOP_VERSION?.trim();
    const sha = env.MEETSUITE_WINDOWS_SHA256?.trim().toLowerCase();
    return {
        windows: {
            available: isHttps(env.MEETSUITE_WINDOWS_DOWNLOAD_URL),
            version: version && /^[0-9A-Za-z][0-9A-Za-z.+-]{0,24}$/.test(version) ? version : null,
            sha256: sha && /^[a-f0-9]{64}$/.test(sha) ? sha : null,
            signed: env.MEETSUITE_INSTALLER_SIGNED?.trim() === '1',
        },
    };
}
