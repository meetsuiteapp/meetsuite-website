import Link from 'next/link';
import { MarketingSubpage } from '@/components/marketing/marketing-subpage';

export default function BlogPage() {
    return (
        <MarketingSubpage title="Blog">
            <p>Articles on client calls, playbooks, and follow-ups are on the way. Check back soon.</p>
            <p style={{ marginTop: 16 }}>
                <Link href="/" className="btn">
                    Back to home
                </Link>
            </p>
        </MarketingSubpage>
    );
}