import { MarketingChrome } from '@/components/marketing/marketing-chrome';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { getWebSessionUser } from '@/lib/web-session';

export async function MarketingSubpage({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    const user = await getWebSessionUser();
    const session = user
        ? { email: user.email, name: user.name ?? user.email.split('@')[0] }
        : null;

    return (
        <MarketingChrome session={session}>
            <main className="c" style={{ paddingTop: 120, paddingBottom: 80, minHeight: '55vh' }}>
                <div className="w">
                    <h1 className="rv v" style={{ fontSize: '2rem', marginBottom: 12 }}>
                        {title}
                    </h1>
                    <div className="mu rv v" style={{ maxWidth: '42em', lineHeight: 1.6 }}>
                        {children}
                    </div>
                </div>
            </main>
            <MarketingFooter />
        </MarketingChrome>
    );
}