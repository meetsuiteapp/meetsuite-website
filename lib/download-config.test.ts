import { describe, expect, it } from 'vitest';
import { getDownloadInfo } from './download-config';
import { PUBLIC_INDEXABLE_ROUTES } from './seo/routes';

describe('getDownloadInfo', () => {
    it('offers nothing until an https installer URL is configured', () => {
        expect(getDownloadInfo({}).windows.available).toBe(false);
        expect(getDownloadInfo({ MEETSUITE_WINDOWS_DOWNLOAD_URL: 'http://x.test/a.exe' }).windows.available).toBe(false);
        expect(getDownloadInfo({ MEETSUITE_WINDOWS_DOWNLOAD_URL: 'not a url' }).windows.available).toBe(false);
        expect(getDownloadInfo({ MEETSUITE_WINDOWS_DOWNLOAD_URL: 'https://downloads.example.com/MeetSuite_Setup.exe' }).windows.available).toBe(true);
    });
    it('accepts only well-formed version and checksum values and never invents them', () => {
        const info = getDownloadInfo({ MEETSUITE_DESKTOP_VERSION: '1.2.3', MEETSUITE_WINDOWS_SHA256: 'A'.repeat(64) });
        expect(info.windows.version).toBe('1.2.3');
        expect(info.windows.sha256).toBe('a'.repeat(64));
        const bad = getDownloadInfo({ MEETSUITE_DESKTOP_VERSION: '<script>', MEETSUITE_WINDOWS_SHA256: 'xyz' });
        expect(bad.windows.version).toBeNull();
        expect(bad.windows.sha256).toBeNull();
        expect(getDownloadInfo({}).windows).toMatchObject({ version: null, sha256: null, signed: false });
    });
    it('treats the installer as signed only when explicitly declared', () => {
        expect(getDownloadInfo({ MEETSUITE_INSTALLER_SIGNED: '1' }).windows.signed).toBe(true);
        expect(getDownloadInfo({ MEETSUITE_INSTALLER_SIGNED: 'true' }).windows.signed).toBe(false);
    });
    it('lists the download page in the sitemap routes', () => {
        expect(PUBLIC_INDEXABLE_ROUTES.map(r => r.path)).toContain('/download');
    });
});
