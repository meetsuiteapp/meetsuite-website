import Link from 'next/link';
import { MarketingSubpage } from '@/components/marketing/marketing-subpage';

export default function AboutPage() {
    return (
        <MarketingSubpage title="About MeetSuite">
            <p>
                We’re building the copilot for client calls — prepared before, on track during, followed up
                after. Full company story and team profiles are coming soon.
            </p>
            <p style={{ marginTop: 16 }}>
                <Link href="/#contact" className="btn">
                    Contact us
                </Link>
            </p>
        </MarketingSubpage>
    );
}