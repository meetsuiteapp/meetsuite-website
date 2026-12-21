import Link from 'next/link';
import { MarketingSubpage } from '@/components/marketing/marketing-subpage';

export default function LegalPage() {
    return (
        <MarketingSubpage title="Legal">
            <p id="privacy">
                <strong>Privacy policy</strong> — Full policy text is being finalized. Until then, contact us for
                privacy questions at any time via the{' '}
                <Link href="/#contact" style={{ textDecoration: 'underline' }}>
                    contact form
                </Link>
                .
            </p>
            <p id="terms" style={{ marginTop: 20 }}>
                <strong>Terms of service</strong> — Terms for MeetSuite accounts and billing will be published here
                before paid plans go live.
            </p>
            <p style={{ marginTop: 20 }}>
                <Link href="/#trust" className="btn">
                    Security overview
                </Link>
            </p>
        </MarketingSubpage>
    );
}