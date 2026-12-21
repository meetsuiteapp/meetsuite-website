import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketingSubpage } from '@/components/marketing/marketing-subpage';
import { getDownloadInfo } from '@/lib/download-config';

export const metadata: Metadata = {
    title: 'Download MeetSuite',
    description: 'Download the MeetSuite desktop app for Windows. Sign in with your MeetSuite account to start your first call.',
    alternates: { canonical: '/download' },
};
export const dynamic = 'force-dynamic';

export default function DownloadPage() {
    const { windows } = getDownloadInfo();
    return (
        <MarketingSubpage title="Download MeetSuite">
            <p>
                MeetSuite runs as a desktop app next to your video call, and your account, plan and call history live on this
                website. Download the app, then sign in with the same account.
            </p>

            <div style={{ marginTop: 28 }}>
                <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Windows</h2>
                {windows.available ? (
                    <>
                        <p>
                            <a className="btn p l" href="/api/download" data-testid="download-windows">
                                Download for Windows{windows.version ? ` (v${windows.version})` : ''}
                            </a>
                        </p>
                        {windows.sha256 && (
                            <p style={{ marginTop: 10, fontSize: '.85rem', wordBreak: 'break-all' }}>
                                SHA-256: <code>{windows.sha256}</code>
                            </p>
                        )}
                        {!windows.signed && (
                            <p style={{ marginTop: 10, fontSize: '.9rem' }}>
                                This early build is not code-signed yet, so Windows SmartScreen may warn you before it runs. Only
                                download it from this page.
                            </p>
                        )}
                    </>
                ) : (
                    <>
                        <p data-testid="download-unavailable">The Windows installer is not published yet. Join the waitlist and we will tell you when it is ready.</p>
                        <p style={{ marginTop: 12 }}>
                            <Link className="btn p" href="/#start">
                                Join the waitlist
                            </Link>
                        </p>
                    </>
                )}
                <p style={{ marginTop: 14, fontSize: '.9rem' }}>Requires Windows 10 or 11 (64-bit or ARM64) and a microphone.</p>
            </div>

            <div style={{ marginTop: 28 }}>
                <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>macOS</h2>
                <p>A Mac version is not available yet.</p>
            </div>

            <div style={{ marginTop: 28 }}>
                <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Getting started</h2>
                <ol style={{ paddingLeft: '1.2em', lineHeight: 1.7 }}>
                    <li>
                        <Link href="/signup" style={{ textDecoration: 'underline' }}>
                            Create your account
                        </Link>{' '}
                        and verify your email.
                    </li>
                    <li>Install the app and choose Sign in. Your browser opens to approve the connection.</li>
                    <li>Set up your call, test your audio, and press Start.</li>
                </ol>
                <p style={{ marginTop: 14 }}>
                    <Link className="btn" href="/signup">
                        Create an account
                    </Link>{' '}
                    <Link className="btn" href="/login">
                        Sign in
                    </Link>
                </p>
            </div>
        </MarketingSubpage>
    );
}
