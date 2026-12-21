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

const STEPS = [
    { title: 'Create your account', text: 'Sign up on this website and verify your email.', href: '/signup', cta: 'Create an account' },
    { title: 'Install and sign in', text: 'Open the app and choose Sign in. Your browser opens to approve the connection.' },
    { title: 'Start your first call', text: 'Set up the call, test your audio and press Start. Your plan and history stay in your account.' },
];

export default function DownloadPage() {
    const { windows } = getDownloadInfo();
    return (
        <MarketingSubpage
            title="Download MeetSuite"
            lead="MeetSuite runs as a desktop app next to your video call. Your account, plan and call history live on this website."
            bare
        >
            <div className="gr two">
                <div className="cd rv v" data-testid="platform-windows">
                    <div className="mi">
                        <svg className="ic">
                            <use href="#dl" />
                        </svg>
                    </div>
                    <h3>Windows{windows.version ? ` · v${windows.version}` : ''}</h3>
                    {windows.available ? (
                        <>
                            <p>Windows 10 or 11 (64-bit or ARM64) and a microphone.</p>
                            <a className="btn p l" href="/api/download" data-testid="download-windows">
                                Download for Windows
                            </a>
                            {windows.sha256 && (
                                <p className="fine">
                                    SHA-256 <code>{windows.sha256}</code>
                                </p>
                            )}
                            {!windows.signed && (
                                <p className="fine">
                                    This early build is not code-signed yet, so Windows SmartScreen may warn you before it runs. Only
                                    download it from this page.
                                </p>
                            )}
                        </>
                    ) : (
                        <>
                            <p data-testid="download-unavailable">
                                The Windows installer is not published yet. Join the waitlist and we will tell you when it is ready.
                            </p>
                            <Link className="btn p l" href="/#start">
                                Join the waitlist
                            </Link>
                            <p className="fine">Will require Windows 10 or 11 (64-bit or ARM64) and a microphone.</p>
                        </>
                    )}
                </div>

                <div className="cd off rv v" data-testid="platform-macos">
                    <div className="mi">
                        <svg className="ic">
                            <use href="#lay" />
                        </svg>
                    </div>
                    <h3>macOS</h3>
                    <p>A Mac version is not available yet.</p>
                    <Link className="btn" href="/#start">
                        Join the waitlist
                    </Link>
                </div>
            </div>

            <h2 className="sp-h rv v">Get started in three steps</h2>
            <div className="gr">
                {STEPS.map((step, index) => (
                    <div className="cd rv v" key={step.title}>
                        <div className="mi">
                            <span className="num">{index + 1}</span>
                        </div>
                        <h3>{step.title}</h3>
                        <p>{step.text}</p>
                        {step.href && (
                            <Link className="btn" href={step.href}>
                                {step.cta}
                            </Link>
                        )}
                    </div>
                ))}
            </div>
            <p className="sp-lead rv v" style={{ marginTop: 28 }}>
                Already have an account? <Link href="/login" style={{ textDecoration: 'underline' }}>Sign in</Link>
            </p>
        </MarketingSubpage>
    );
}
