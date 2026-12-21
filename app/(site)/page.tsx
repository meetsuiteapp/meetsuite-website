import { MarketingChrome } from '@/components/marketing/marketing-chrome';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingHome } from '@/components/marketing/marketing-home';
import { getWebSessionUser } from '@/lib/web-session';

export default async function HomePage() {
    const user = await getWebSessionUser();
    const session = user
        ? { email: user.email, name: user.name ?? user.email.split('@')[0] }
        : null;

    return (
        <MarketingChrome session={session}>
            <MarketingHome />
            <MarketingFooter />
        </MarketingChrome>
    );
}