import Link from 'next/link';

export function AuthAside() {
    return (
        <aside className="al">
            <Link className="logo" href="/">
                <span className="mk" />
                MeetSuite
            </Link>
            <div>
                <h2>Prepared for every client call.</h2>
                <ul>
                    <li>Pre-call briefs built from your own files</li>
                    <li>Private talking points and a promise log</li>
                    <li>Follow-ups drafted in your voice</li>
                </ul>
                <div className="gl" style={{ borderRadius: 14, padding: 14, maxWidth: 340, fontSize: '.88rem' }}>
                    <span className="tbn rc">Consent logged</span>
                    <p style={{ margin: '10px 0 0' }}>
                        <b>Commitment:</b> send revised scope to Acme by Friday.
                    </p>
                </div>
            </div>
            <p style={{ color: '#9aa0b3', fontSize: '.85rem', margin: 0 }}>
                Your calls and notes stay private to your account.
            </p>
        </aside>
    );
}